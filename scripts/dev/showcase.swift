// Empaqueta la misma captura en GIF con pausas de lectura y en vídeo AVC a 8 fps.
// macOS, sin paquetes externos. Uso y formato del guion en docs/media/landing/README.md.
import AVFoundation
import Foundation
import ImageIO
import UniformTypeIdentifiers

struct Shot: Decodable {
  let file: String
  let ticks: Int
}

guard CommandLine.arguments.count == 3 else { fatalError("showcase guion.json salida.gif|mp4") }
let plan = URL(fileURLWithPath: CommandLine.arguments[1])
let output = URL(fileURLWithPath: CommandLine.arguments[2])
let shots = try JSONDecoder().decode([Shot].self, from: Data(contentsOf: plan))
let fps: Int32 = 8
let width = 1280
let height = 720
func frame(_ shot: Shot) -> CGImage {
  let url = plan.deletingLastPathComponent().appendingPathComponent(shot.file)
  guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
    let image = CGImageSourceCreateImageAtIndex(source, 0, nil), shot.ticks > 0
  else {
    fatalError("Fotograma ilegible: \(shot.file)")
  }
  return image
}

func gif() {
  let first = frame(shots[0])
  let gif = CGImageDestinationCreateWithURL(
    output as CFURL, UTType.gif.identifier as CFString, shots.count, nil)!
  CGImageDestinationSetProperties(
    gif, [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFLoopCount: 0]] as CFDictionary)
  var ticks = 0
  for shot in shots {
    autoreleasepool {
      let image = frame(shot)
      precondition(first.width == image.width && first.height == image.height, shot.file)
      // Alternar 12 y 13 centésimas mantiene los 8 fps del motor.
      let delay = Double(((ticks + shot.ticks) * 100 / Int(fps)) - ticks * 100 / Int(fps)) / 100
      CGImageDestinationAddImage(
        gif, image,
        [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFDelayTime: delay]] as CFDictionary)
      ticks += shot.ticks
    }
  }
  precondition(CGImageDestinationFinalize(gif))
}

func video() throws {
  if FileManager.default.fileExists(atPath: output.path) {
    try FileManager.default.removeItem(at: output)
  }
  let writer = try AVAssetWriter(outputURL: output, fileType: .mp4)
  writer.shouldOptimizeForNetworkUse = true
  let input = AVAssetWriterInput(
    mediaType: .video,
    outputSettings: [
      AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: width, AVVideoHeightKey: height,
      AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: 1_100_000,
        AVVideoExpectedSourceFrameRateKey: Int(fps), AVVideoMaxKeyFrameIntervalKey: Int(fps) * 2,
        AVVideoAllowFrameReorderingKey: false,
      ],
    ])
  let adaptor = AVAssetWriterInputPixelBufferAdaptor(
    assetWriterInput: input,
    sourcePixelBufferAttributes: [
      kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
      kCVPixelBufferWidthKey as String: width, kCVPixelBufferHeightKey as String: height,
      kCVPixelBufferCGImageCompatibilityKey as String: true,
      kCVPixelBufferCGBitmapContextCompatibilityKey as String: true,
    ])
  writer.add(input)
  guard writer.startWriting() else { throw writer.error! }
  writer.startSession(atSourceTime: .zero)
  var ticks: Int64 = 0
  for shot in shots {
    try autoreleasepool {
      let image = frame(shot)
      precondition(image.width == width && image.height == height)
      var buffer: CVPixelBuffer?
      precondition(
        CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &buffer)
          == kCVReturnSuccess)
      let pixels = buffer!
      CVPixelBufferLockBaseAddress(pixels, [])
      let context = CGContext(
        data: CVPixelBufferGetBaseAddress(pixels), width: width, height: height,
        bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(pixels),
        space: CGColorSpace(name: CGColorSpace.sRGB)!,
        bitmapInfo: CGBitmapInfo.byteOrder32Little.rawValue
          | CGImageAlphaInfo.premultipliedFirst.rawValue)!
      context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
      CVPixelBufferUnlockBaseAddress(pixels, [])
      for _ in 0..<shot.ticks {
        while !input.isReadyForMoreMediaData {
          guard writer.status == .writing else { throw writer.error! }
          Thread.sleep(forTimeInterval: 0.003)
        }
        guard adaptor.append(pixels, withPresentationTime: CMTime(value: ticks, timescale: fps))
        else {
          throw writer.error!
        }
        ticks += 1
      }
    }
  }
  input.markAsFinished()
  writer.endSession(atSourceTime: CMTime(value: ticks, timescale: fps))
  let done = DispatchSemaphore(value: 0)
  writer.finishWriting { done.signal() }
  done.wait()
  if let error = writer.error { throw error }
}
if output.pathExtension == "gif" {
  gif()
} else if output.pathExtension == "mp4" {
  try video()
} else {
  fatalError("Formato desconocido")
}
print(output.lastPathComponent, Double(shots.reduce(0) { $0 + $1.ticks }) / Double(fps), "s")
