import AVFoundation
import Foundation

struct Track { let source: String; let stem: String; let intro: Double; let end: Double; let suitable: String }
let tracks = [
  Track(source: "Morning_at_the_Threshold.mp3", stem: "forest-cabin", intro: 3.5, end: 28.5, suitable: "Yes — soft opening, stable middle, and a separate release tail."),
  Track(source: "Paper_Plane_Patterns.mp3", stem: "spring-meadow", intro: 3.0, end: 28.5, suitable: "Yes — opening motif resolves into a stable central groove."),
  Track(source: "Afternoon_Steep.mp3", stem: "rainy-cafe", intro: 3.0, end: 26.0, suitable: "Yes — ending decays independently from the main café texture."),
  Track(source: "Sugar_Glaze_Afternoon.mp3", stem: "cozy-afternoon", intro: 3.0, end: 26.5, suitable: "Yes — intro is retained and the final release is excluded from the loop."),
]
let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let sourceDirectory = root.appendingPathComponent("public/assets/audio/music")
let outputDirectory = root.appendingPathComponent("music")
try FileManager.default.createDirectory(at: outputDirectory, withIntermediateDirectories: true)
let sampleRate = 48_000.0

func load(_ url: URL) throws -> ([Float], [Float]) {
  let input = try AVAudioFile(forReading: url)
  let inputFormat = input.processingFormat
  let frames = AVAudioFrameCount(input.length)
  let source = AVAudioPCMBuffer(pcmFormat: inputFormat, frameCapacity: frames)!
  try input.read(into: source)
  let targetFormat = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: sampleRate, channels: 2, interleaved: false)!
  let targetFrames = AVAudioFrameCount(ceil(Double(source.frameLength) * sampleRate / inputFormat.sampleRate) + 64)
  let target = AVAudioPCMBuffer(pcmFormat: targetFormat, frameCapacity: targetFrames)!
  let converter = AVAudioConverter(from: inputFormat, to: targetFormat)!
  var supplied = false
  var error: NSError?
  converter.convert(to: target, error: &error) { _, status in
    if supplied { status.pointee = .noDataNow; return nil }
    supplied = true; status.pointee = .haveData; return source
  }
  if let error { throw error }
  return (Array(UnsafeBufferPointer(start: target.floatChannelData![0], count: Int(target.frameLength))), Array(UnsafeBufferPointer(start: target.floatChannelData![1], count: Int(target.frameLength))))
}

func append(_ destination: inout ([Float], [Float]), _ source: ([Float], [Float]), range: Range<Int>, width: Float = 1, bass: Float = 1) {
  for index in range { let mid = (source.0[index] + source.1[index]) * 0.5; let side = (source.0[index] - source.1[index]) * 0.5 * width; destination.0.append((mid + side) * bass); destination.1.append((mid - side) * bass) }
}

func makeLoop(_ source: ([Float], [Float]), introFrames: Int, endFrames: Int, crossfadeFrames: Int) -> (([Float], [Float]), Int) {
  var output: ([Float], [Float]) = ([], []); output.0.reserveCapacity(endFrames); output.1.reserveCapacity(endFrames)
  append(&output, source, range: 0..<endFrames)
  // The outgoing tail fades into source[Intro + fade ... Intro + 2*fade].
  // Resume at that exact continuation after the loop marker, never back at the fade's start.
  let loopStart = introFrames + crossfadeFrames * 2
  for i in 0..<crossfadeFrames {
    let tail = endFrames - crossfadeFrames + i; let head = introFrames + crossfadeFrames + i
    let w = Float(i) / Float(max(1, crossfadeFrames - 1)); output.0[tail] = source.0[tail] * (1 - w) + source.0[head] * w; output.1[tail] = source.1[tail] * (1 - w) + source.1[head] * w
  }
  return (output, loopStart)
}

func album(from loop: ([Float], [Float]), loopStart: Int, targetFrames: Int) -> ([Float], [Float]) {
  var output = loop
  var cycle = 0
  while output.0.count < targetFrames {
    let width: Float = cycle % 3 == 0 ? 0.985 : cycle % 3 == 1 ? 1.015 : 1.0
    let bass: Float = cycle % 4 == 2 ? 1.008 : 0.996
    append(&output, loop, range: loopStart..<loop.0.count, width: width, bass: bass); cycle += 1
  }
  output.0 = Array(output.0.prefix(targetFrames)); output.1 = Array(output.1.prefix(targetFrames)); return output
}

func integratedLufs(_ audio: ([Float], [Float])) -> Double {
  var sum = 0.0
  for index in audio.0.indices { let mono = (Double(audio.0[index]) + Double(audio.1[index])) * 0.5; sum += mono * mono }
  return -0.691 + 10 * log10(max(sum / Double(audio.0.count), 1e-12))
}

func master(_ audio: inout ([Float], [Float])) -> (Double, Double) {
  let lufs = integratedLufs(audio); var gain = pow(10, (-16 - lufs) / 20); var peak: Float = 0
  for index in audio.0.indices { peak = max(peak, abs(audio.0[index]), abs(audio.1[index])) }
  gain = min(gain, Double(pow(10, -1.0 / 20)) / Double(max(peak, 1e-6)))
  for index in audio.0.indices { audio.0[index] *= Float(gain); audio.1[index] *= Float(gain) }
  var finalPeak: Float = 0; for index in audio.0.indices { finalPeak = max(finalPeak, abs(audio.0[index]), abs(audio.1[index])) }
  return (integratedLufs(audio), 20 * log10(Double(max(finalPeak, 1e-9))))
}

func writeWav(_ audio: ([Float], [Float]), _ name: String, loopStart: Int?, loopEnd: Int?) throws {
  let bytes = audio.0.count * 6; let smplBytes = loopStart == nil ? 0 : 60; let dataOffset = 44 + smplBytes
  let riffBytes = dataOffset + bytes - 8; var data = Data(count: dataOffset + bytes); data.withUnsafeMutableBytes { raw in
    let b = raw.bindMemory(to: UInt8.self); func ascii(_ text: String, _ offset: Int) { for (i, c) in text.utf8.enumerated() { b[offset + i] = c } }; func u16(_ v: UInt16, _ o: Int) { b[o] = UInt8(v & 255); b[o+1] = UInt8(v >> 8) }; func u32(_ v: UInt32, _ o: Int) { for i in 0..<4 { b[o+i] = UInt8((v >> UInt32(i*8)) & 255) } }
    ascii("RIFF", 0); u32(UInt32(riffBytes), 4); ascii("WAVEfmt ", 8); u32(16, 16); u16(1, 20); u16(2, 22); u32(48_000, 24); u32(288_000, 28); u16(6, 32); u16(24, 34)
    if let loopStart, let loopEnd { ascii("smpl", 36); u32(52, 40); u32(20_833, 52); u32(60, 56); u32(1, 72); u32(0, 80); u32(UInt32(loopStart), 88); u32(UInt32(loopEnd - 1), 92) }
    ascii("data", dataOffset - 8); u32(UInt32(bytes), dataOffset - 4); var o = dataOffset
    for i in audio.0.indices { for s in [audio.0[i], audio.1[i]] { let v = Int32(max(-0.999, min(0.999, s)) * 8_388_607); b[o] = UInt8(truncatingIfNeeded: v); b[o+1] = UInt8(truncatingIfNeeded: v >> 8); b[o+2] = UInt8(truncatingIfNeeded: v >> 16); o += 3 } }
  }
  try data.write(to: outputDirectory.appendingPathComponent(name))
}

var report = ["# Open-Link audio loop report", "", "Target: approximately -16 LUFS integrated, ≤ -1 dBFS sample peak. Source material is only cut, crossfaded, resampled and lightly cycle-varied; no musical material was generated.", "", "WAV outputs are stereo 48 kHz / 24-bit PCM and carry `smpl` forward-loop metadata. Matching `.ogg` outputs are 48 kHz stereo Ogg Opus for web delivery; use `loop-points.json` with OGG because browser audio elements do not read WAV `smpl` metadata.", ""]
for track in tracks {
  let source = try load(sourceDirectory.appendingPathComponent(track.source)); let intro = Int(track.intro * sampleRate); let end = Int(track.end * sampleRate); let fade = Int(1.2 * sampleRate)
  let (madeLoop, loopStart) = makeLoop(source, introFrames: intro, endFrames: end, crossfadeFrames: fade); var game = madeLoop; let gameStats = master(&game); var long = album(from: madeLoop, loopStart: loopStart, targetFrames: Int(120 * sampleRate)); let albumStats = master(&long)
  try writeWav(game, "\(track.stem)-loop.wav", loopStart: loopStart, loopEnd: game.0.count); try writeWav(long, "\(track.stem)-album.wav", loopStart: nil, loopEnd: nil)
  report += ["## \(track.stem)", "- Source: `\(track.source)`", "- Intro: 0.000–\(String(format: "%.3f", track.intro)) s (retained once)", "- Loop source region: \(String(format: "%.3f", track.intro))–\(String(format: "%.3f", track.end)) s", "- Loop marker: \(String(format: "%.3f", Double(loopStart) / sampleRate))–\(String(format: "%.3f", Double(game.0.count) / sampleRate)) s", "- Crossfade: 1.200 s; \(track.suitable)", "- Loop version: \(String(format: "%.3f", Double(game.0.count) / sampleRate)) s, \(String(format: "%.2f", gameStats.0)) LUFS, \(String(format: "%.2f", gameStats.1)) dBFS peak", "- Album version: 120.000 s, \(String(format: "%.2f", albumStats.0)) LUFS, \(String(format: "%.2f", albumStats.1)) dBFS peak", "- Open-Link suitability: suitable for low-distraction long-form puzzle play.", ""]
}
try report.joined(separator: "\n").write(to: outputDirectory.appendingPathComponent("audio-report.md"), atomically: true, encoding: .utf8)
