import AVFoundation
import Foundation

let files = CommandLine.arguments.dropFirst()
guard !files.isEmpty else { fatalError("usage: swift analyze-music.swift <audio files>") }

for path in files {
  let file = try AVAudioFile(forReading: URL(fileURLWithPath: path))
  let format = file.processingFormat
  let frames = AVAudioFrameCount(file.length)
  let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames)!
  try file.read(into: buffer)
  let channels = buffer.floatChannelData!
  let count = Int(buffer.frameLength)
  let window = max(1, Int(format.sampleRate))
  var report: [[String: Double]] = []
  for start in stride(from: 0, to: count, by: window) {
    let end = min(count, start + window)
    var energy: Double = 0
    var peak: Float = 0
    for index in start..<end {
      for channel in 0..<Int(format.channelCount) {
        let sample = channels[channel][index]
        energy += Double(sample * sample)
        peak = max(peak, abs(sample))
      }
    }
    let samples = Double((end - start) * Int(format.channelCount))
    report.append(["start": Double(start) / format.sampleRate, "rmsDb": 20 * log10(max(1e-9, sqrt(energy / samples))), "peakDb": 20 * log10(max(1e-9, Double(peak)))])
  }
  let output: [String: Any] = ["file": path, "sampleRate": format.sampleRate, "channels": format.channelCount, "duration": Double(count) / format.sampleRate, "seconds": report]
  let data = try JSONSerialization.data(withJSONObject: output, options: [.prettyPrinted, .sortedKeys])
  print(String(decoding: data, as: UTF8.self))
}
