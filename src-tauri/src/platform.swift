import AppKit
import ScreenCaptureKit
import Vision

private var panel: NSPanel?
private var timer: Timer?

private func game() -> (CGWindowID, CGRect)? {
  let windows =
    CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], 0)
    as? [[String: Any]] ?? []
  for w in windows where w[kCGWindowLayer as String] as? Int == 0 {
    guard let id = w[kCGWindowNumber as String] as? CGWindowID,
      let data = w[kCGWindowBounds as String] as? NSDictionary,
      let rect = CGRect(dictionaryRepresentation: data), rect.width > 300
    else { continue }
    guard w[kCGWindowName as String] as? String == "Path of Exile 2",
      w[kCGWindowOwnerPID as String] as? Int32
        == NSWorkspace.shared.frontmostApplication?.processIdentifier
    else { return nil }
    return (id, rect)
  }
  return nil
}

// Called on the AppKit main thread. Coordinates are normalized from the top left.
@_cdecl("present_rows")
public func presentRows(_ id: UInt32, _ json: UnsafePointer<CChar>) {
  timer?.invalidate()
  panel?.orderOut(nil)
  panel = nil
  func target() -> (CGWindowID, CGRect)? {
    if id != 0 { return game() }
    guard let screen = NSScreen.main, let first = NSScreen.screens.first else { return nil }
    let rect = screen.frame
    return (
      0,
      CGRect(
        x: rect.minX, y: first.frame.height - rect.maxY, width: rect.width, height: rect.height)
    )
  }
  guard let (current, bounds) = target(), current == id,
    let rows = try? JSONDecoder().decode([Row].self, from: Data(String(cString: json).utf8)),
    !rows.isEmpty
  else { return }
  let window = NSPanel(
    contentRect: bounds, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered,
    defer: false)
  window.isOpaque = false
  window.backgroundColor = .clear
  window.hasShadow = false
  window.ignoresMouseEvents = true
  window.level = .floating
  window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
  let start = Date()
  func update() {
    guard let (active, rect) = target(), active == id, Date().timeIntervalSince(start) < 8 else {
      timer?.invalidate()
      timer = nil
      window.orderOut(nil)
      panel = nil
      return
    }
    let top = NSScreen.screens.first?.frame.height ?? 0
    window.setFrame(
      CGRect(x: rect.minX, y: top - rect.maxY, width: rect.width, height: rect.height),
      display: true)
    for (label, row) in zip(window.contentView!.subviews, rows) {
      label.setFrameOrigin(NSPoint(x: rect.width * row.x + 6, y: rect.height * (1 - row.y) - 12))
      label.isHidden = label.frame.maxX > rect.width
    }
  }
  for row in rows {
    let label = NSTextField(labelWithString: row.text)
    label.font = .boldSystemFont(ofSize: 14)
    label.alignment = .center
    label.textColor = .white
    label.frame.size = NSSize(width: 160, height: 24)
    label.wantsLayer = true
    label.layer?.backgroundColor = NSColor.black.withAlphaComponent(0.85).cgColor
    label.layer?.borderColor = NSColor.systemYellow.cgColor
    label.layer?.borderWidth = row.best ? 2 : 0
    window.contentView?.addSubview(label)
  }
  panel = window
  update()
  window.orderFrontRegardless()
  timer = Timer.scheduledTimer(withTimeInterval: 0.08, repeats: true) { _ in update() }
}

private struct Row: Decodable {
  let text: String
  let x, y: Double
  let best: Bool
}

@_cdecl("scan_game")
public func scanGame() -> UnsafeMutablePointer<CChar>? {
  guard CGPreflightScreenCaptureAccess() || CGRequestScreenCaptureAccess() else {
    return strdup("Нет разрешения на запись экрана")
  }
  guard let (id, _) = game() else { return strdup("Path of Exile 2 вне фокуса") }
  let done = DispatchSemaphore(value: 0)
  var result = "Ошибка захвата"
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
      let image = try await SCScreenshotManager.captureImage(
        contentFilter: filter, configuration: config)
      let request = VNRecognizeTextRequest()
      request.recognitionLanguages = ["en-US"]
      request.usesLanguageCorrection = false
      try VNImageRequestHandler(cgImage: image).perform([request])
      var lines = [[String: Any]]()
      for observation in request.results ?? [] {
        guard let item = observation.topCandidates(1).first, item.confidence >= 0.85 else {
          continue
        }
        let box = observation.boundingBox
        lines.append(["text": item.string, "x": box.maxX, "y": 1 - box.midY])
      }
      let data = try JSONSerialization.data(withJSONObject: [
        "id": id, "width": image.width, "height": image.height, "lines": lines,
      ])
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
