import AppKit
import ScreenCaptureKit
import Vision

private var panel: NSPanel?
private var panelID: UInt32 = 0
private var timer: Timer?

private func game() -> (CGWindowID, CGRect, Int)? {
  let windows =
    CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], 0)
    as? [[String: Any]] ?? []
  // CrossOver raises the focused fullscreen game above the macOS menu bar.
  guard let pid = NSWorkspace.shared.frontmostApplication?.processIdentifier else { return nil }
  for w in windows where w[kCGWindowOwnerPID as String] as? Int32 == pid {
    guard w[kCGWindowName as String] as? String == "Path of Exile 2",
      let level = w[kCGWindowLayer as String] as? Int
    else { continue }
    guard let id = w[kCGWindowNumber as String] as? CGWindowID,
      let data = w[kCGWindowBounds as String] as? NSDictionary,
      let rect = CGRect(dictionaryRepresentation: data), rect.width > 300
    else { continue }
    return (id, rect, level)
  }
  return nil
}

// Called on the AppKit main thread. Coordinates are normalized from the top left.
@_cdecl("present_rows")
public func presentRows(_ id: UInt32, _ json: UnsafePointer<CChar>, _ seconds: Double) {
  timer?.invalidate()
  timer = nil
  // Redrawing into the panel already on screen keeps a scrolled list from blinking.
  let shown = panel
  let shownID = panelID
  panel = nil
  func discard() { shown?.orderOut(nil) }
  func target() -> (CGWindowID, CGRect, Int)? {
    if id != 0 { return game() }
    guard let screen = NSScreen.main, let first = NSScreen.screens.first else { return nil }
    let rect = screen.frame
    return (
      0,
      CGRect(
        x: rect.minX, y: first.frame.height - rect.maxY, width: rect.width, height: rect.height), 0
    )
  }
  guard let (current, bounds, _) = target(), current == id,
    let rows = try? JSONDecoder().decode([Row].self, from: Data(String(cString: json).utf8)),
    !rows.isEmpty
  else {
    discard()
    return
  }
  let reused = shownID == id ? shown : nil
  if reused == nil { discard() }
  let window =
    reused
    ?? NSPanel(
      contentRect: bounds, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered,
      defer: false)
  window.contentView?.subviews.forEach { $0.removeFromSuperview() }
  window.isOpaque = false
  window.backgroundColor = .clear
  window.hasShadow = false
  window.ignoresMouseEvents = true
  window.level = .floating
  window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
  let start = Date()
  func update() {
    guard let (active, rect, level) = target(), active == id, Date().timeIntervalSince(start) < seconds
    else {
      timer?.invalidate()
      timer = nil
      window.orderOut(nil)
      panel = nil
      return
    }
    window.level = NSWindow.Level(rawValue: max(NSWindow.Level.floating.rawValue, level + 1))
    let top = NSScreen.screens.first?.frame.height ?? 0
    window.setFrame(
      CGRect(x: rect.minX, y: top - rect.maxY, width: rect.width, height: rect.height),
      display: true)
    for (label, row) in zip(window.contentView!.subviews, rows) {
      // A reward list at the right edge keeps its price on screen.
      let x = min(rect.width * row.x + 6, rect.width - label.frame.width - 6)
      label.setFrameOrigin(NSPoint(x: x, y: rect.height * (1 - row.y) - 14))
    }
  }
  for row in rows { window.contentView?.addSubview(chip(row)) }
  panel = window
  panelID = id
  update()
  window.orderFrontRegardless()
  timer = Timer.scheduledTimer(withTimeInterval: 0.08, repeats: true) { _ in update() }
}

private struct Row: Decodable {
  let text: String
  let chaos, div: Double?
  let x, y: Double
  let estimated: Bool?
  let best: Bool
}

private var icons: [Int32: NSImage] = [:]

/// The site's orb icons: 0 is chaos, 1 is divine.
@_cdecl("set_icon")
public func setIcon(_ kind: Int32, _ bytes: UnsafePointer<UInt8>, _ count: Int) {
  icons[kind] = NSImage(data: Data(bytes: bytes, count: count))
}

// Same rounding as the site: never three digits after the comma.
private func amount(_ value: Double) -> (String, String) {
  let format = NumberFormatter()
  format.locale = Locale(identifier: "ru_RU")
  format.numberStyle = .decimal
  if value >= 1 {
    format.maximumFractionDigits = value >= 100 ? 0 : value >= 10 ? 1 : 2
  } else {
    format.usesSignificantDigits = true
    format.maximumSignificantDigits = 2
  }
  let text = format.string(from: NSNumber(value: value)) ?? ""
  guard let comma = text.firstIndex(of: ",") else { return (text, "") }
  return (String(text[..<comma]), String(text[comma...]))
}

/// A price as the site prints it: large whole part, small fraction, orb, short unit name.
private func price(_ row: Row) -> NSAttributedString {
  func colour(_ red: CGFloat, _ green: CGFloat, _ blue: CGFloat) -> NSColor {
    row.best ? .black : NSColor(red: red / 255, green: green / 255, blue: blue / 255, alpha: 1)
  }
  let gold = colour(255, 209, 139)
  let out = NSMutableAttributedString()
  func write(_ text: String, _ size: CGFloat, _ weight: NSFont.Weight, _ color: NSColor) {
    let font = NSFont.monospacedDigitSystemFont(ofSize: size, weight: weight)
    out.append(
      NSAttributedString(string: text, attributes: [.font: font, .foregroundColor: color]))
  }
  func money(_ value: Double, _ kind: Int32, _ name: String, _ color: NSColor) {
    let (whole, fraction) = amount(value)
    write(whole, 18, .heavy, gold)
    write(fraction, 13, .bold, gold)
    if let image = icons[kind] {
      let attachment = NSTextAttachment()
      attachment.image = image
      attachment.bounds = CGRect(x: 0, y: -4, width: 19, height: 19)
      write(" ", 8, .regular, gold)
      out.append(NSAttributedString(attachment: attachment))
    }
    write(" " + name, 11, .heavy, color)
  }
  if row.estimated == true { write("≈ ", 13, .bold, gold) }
  if let chaos = row.chaos { money(chaos, 0, "C", colour(157, 143, 255)) }
  // Below a tenth of a divine the long tail says nothing that chaos does not.
  if let div = row.div, div >= 0.1 {
    write("   ", 11, .regular, gold)
    money(div, 1, "DIV", colour(214, 181, 255))
  }
  if row.chaos == nil {
    write(row.text, 13, .bold, row.best ? .black : .white)
  }
  return out
}

private func chip(_ row: Row) -> NSView {
  let label = NSTextField(labelWithAttributedString: price(row))
  let text = label.intrinsicContentSize
  let chip = NSView(
    frame: CGRect(x: 0, y: 0, width: ceil(text.width) + 18, height: 28))
  chip.wantsLayer = true
  chip.layer?.cornerRadius = 6
  chip.layer?.backgroundColor =
    (row.best
    ? NSColor(red: 1, green: 0.9, blue: 0, alpha: 1)
    : NSColor(red: 0.04, green: 0.06, blue: 0.11, alpha: 0.94)).cgColor
  label.frame = CGRect(
    x: 9 - 2, y: (28 - text.height) / 2, width: ceil(text.width) + 4, height: text.height)
  chip.addSubview(label)
  return chip
}

// The last scanned frame stays on this Mac so a missed price can be reproduced.
private func keepFrame(_ image: CGImage) {
  let dir = FileManager.default.homeDirectoryForCurrentUser
    .appendingPathComponent("Library/Logs/Expedition")
  try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
  try? NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])?
    .write(to: dir.appendingPathComponent("last.png"))
}

// Vision loads its model on the first request, which takes seconds. Pay that at launch.
@_cdecl("warm_ocr")
public func warmOcr() {
  guard
    let context = CGContext(
      data: nil, width: 640, height: 360, bitsPerComponent: 8, bytesPerRow: 0,
      space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue),
    let image = context.makeImage()
  else { return }
  let request = VNRecognizeTextRequest()
  request.recognitionLanguages = ["en-US"]
  request.usesLanguageCorrection = false
  try? VNImageRequestHandler(cgImage: image).perform([request])
}

// Same 1080-line BGRA coordinate system used by the Windows rune reader.
public typealias ReadRunePixels = @convention(c) (
  UnsafeMutableRawPointer?, UnsafePointer<UInt8>?, UInt, UInt
) -> Void

private func readRunePixels(_ image: CGImage, _ target: UnsafeMutableRawPointer?,
                            _ read: ReadRunePixels) {
  let h = min(image.height, 1080)
  guard h >= 600 else { return }
  let w = Int((Double(image.width) * Double(h) / Double(image.height)).rounded())
  guard (1...8192).contains(w),
    let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                        space: CGColorSpaceCreateDeviceRGB(),
                        bitmapInfo: CGBitmapInfo.byteOrder32Little.rawValue |
                          CGImageAlphaInfo.premultipliedFirst.rawValue),
    let data = ctx.data else { return }
  ctx.interpolationQuality = .high
  ctx.draw(image, in: CGRect(x: 0, y: 0, width: CGFloat(w), height: CGFloat(h)))
  read(target, data.assumingMemoryBound(to: UInt8.self), UInt(w), UInt(h))
}

@_cdecl("scan_game")
public func scanGame(_ quiet: Bool, _ target: UnsafeMutableRawPointer?,
                     _ read: @escaping ReadRunePixels) -> UnsafeMutablePointer<CChar>? {
  guard CGPreflightScreenCaptureAccess() else {
    return strdup("Нет разрешения на запись экрана")
  }
  guard let (id, _, _) = game() else { return strdup("Path of Exile 2 вне фокуса") }
  if !quiet {
    DispatchQueue.main.async {
      presentRows(id, #"[{"text":"Читаю награды…","x":0.38,"y":0.12,"best":false}]"#, 8)
    }
  }
  let done = DispatchSemaphore(value: 0)
  var result = "Не удалось получить окно PoE 2"
  Task.detached {
    defer { done.signal() }
    do {
      let content = try await SCShareableContent.excludingDesktopWindows(
        true, onScreenWindowsOnly: true)
      guard let window = content.windows.first(where: { $0.windowID == id }) else { return }
      let filter = SCContentFilter(desktopIndependentWindow: window)
      let config = SCStreamConfiguration()
      config.showsCursor = false
      config.width = Int(window.frame.width * CGFloat(filter.pointPixelScale))
      config.height = Int(window.frame.height * CGFloat(filter.pointPixelScale))
      let started = Date()
      let image = try await SCScreenshotManager.captureImage(
        contentFilter: filter, configuration: config)
      let captured = Date()
      readRunePixels(image, target, read)
      let request = VNRecognizeTextRequest()
      request.recognitionLanguages = ["en-US"]
      request.usesLanguageCorrection = false
      try? VNImageRequestHandler(cgImage: image).perform([request])
      var lines = [[String: Any]]()
      for observation in request.results ?? [] {
        guard let item = observation.topCandidates(1).first, item.confidence >= 0.3 else {
          continue
        }
        let box = observation.boundingBox
        lines.append(["text": item.string, "x": box.maxX, "y": 1 - box.midY])
      }
      let data = try JSONSerialization.data(withJSONObject: [
        "id": id, "width": image.width, "height": image.height, "lines": lines,
        "captureMs": Int(captured.timeIntervalSince(started) * 1000),
        "ocrMs": Int(Date().timeIntervalSince(captured) * 1000),
      ])
      if !quiet { Task.detached { keepFrame(image) } }
      result = String(decoding: data, as: UTF8.self)
    } catch { result = error.localizedDescription }
  }
  done.wait()
  return strdup(result)
}

@_cdecl("free_scan")
public func freeScan(_ pointer: UnsafeMutablePointer<CChar>) { free(pointer) }

@_cdecl("screen_access")
public func screenAccess(_ request: Bool) -> Bool {
  CGPreflightScreenCaptureAccess() || (request && CGRequestScreenCaptureAccess())
}
