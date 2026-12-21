import AppKit
import ScreenCaptureKit

private var panel: NSPanel?
private var timer: Timer?

private func game() -> (CGWindowID, CGRect)? {
    let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], 0) as? [[String: Any]] ?? []
    for w in windows where w[kCGWindowLayer as String] as? Int == 0 {
        guard let id = w[kCGWindowNumber as String] as? CGWindowID,
              let data = w[kCGWindowBounds as String] as? NSDictionary,
              let rect = CGRect(dictionaryRepresentation: data), rect.width > 300 else { continue }
        guard w[kCGWindowName as String] as? String == "Path of Exile 2",
              w[kCGWindowOwnerPID as String] as? Int32 == NSWorkspace.shared.frontmostApplication?.processIdentifier else { return nil }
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
    guard let (current, bounds) = game(), current == id,
          let rows = try? JSONDecoder().decode([Row].self, from: Data(String(cString: json).utf8)),
          !rows.isEmpty else { return }
    let window = NSPanel(contentRect: bounds, styleMask: [.borderless,.nonactivatingPanel], backing: .buffered, defer: false)
    window.isOpaque = false
    window.backgroundColor = .clear
    window.hasShadow = false
    window.ignoresMouseEvents = true
    window.level = .floating
    window.collectionBehavior = [.canJoinAllSpaces,.fullScreenAuxiliary]
    let start = Date()
    func update() {
        guard let (active, rect) = game(), active == id, Date().timeIntervalSince(start) < 8 else {
            timer?.invalidate()
            timer = nil
            window.orderOut(nil)
            panel = nil
            return
        }
        let top = NSScreen.screens.first?.frame.height ?? 0
        window.setFrame(CGRect(x: rect.minX, y: top-rect.maxY, width: rect.width, height: rect.height), display: true)
        for (label,row) in zip(window.contentView!.subviews, rows) {
            label.setFrameOrigin(NSPoint(x: rect.width*row.x+6, y: rect.height*(1-row.y)-12))
            label.isHidden = label.frame.maxX > rect.width
        }
    }
    for row in rows {
        let label = NSTextField(labelWithString: row.text)
        label.font = .boldSystemFont(ofSize: 14)
        label.alignment = .center
        label.textColor = .white
        label.frame.size = NSSize(width: 160,height: 24)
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
    let x,y: Double
    let best: Bool
}
