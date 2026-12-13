"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const chatView = fs.readFileSync(path.join(root, "ios/FamETC/Features/Chat/ChatView.swift"), "utf8");
const compressionSource = fs.readFileSync(path.join(root, "ios/FamETC/Features/Chat/ChatMediaCompression.swift"), "utf8");
const attachmentSupport = fs.readFileSync(path.join(root, "ios/FamETC/Features/Chat/ChatAttachmentSupport.swift"), "utf8");

test("chat photos are resized and recompressed on device before upload", () => {
  assert.match(compressionSource, /maxPhotoDimension\s*=\s*2048/);
  assert.match(compressionSource, /photoQuality:\s*CGFloat\s*=\s*0\.78/);
  assert.match(compressionSource, /CGImageSourceCreateThumbnailAtIndex/);
  assert.match(compressionSource, /kCGImageDestinationLossyCompressionQuality/);
  assert.match(compressionSource, /sendCompressedAttachment/);
  assert.match(compressionSource, /ChatMediaCompression\.prepare\(picked\)/);
  assert.match(chatView, /sendCompressedAttachment\(picked,\s*roomId:\s*roomId\)/);
});

test("chat videos are exported to a network-friendly smaller rendition before upload", () => {
  assert.match(compressionSource, /AVAssetExportPreset1280x720/);
  assert.match(compressionSource, /AVAssetExportPreset960x540/);
  assert.match(compressionSource, /shouldOptimizeForNetworkUse\s*=\s*true/);
  assert.match(compressionSource, /compressedBytes\s*>=\s*originalBytes/);
  assert.match(compressionSource, /try await exporter\.export\(to:\s*output,\s*as:\s*\.mp4\)/);
  assert.doesNotMatch(compressionSource, /exportPresets\(compatibleWith:/);
  assert.doesNotMatch(compressionSource, /exportAsynchronously/);
  assert.doesNotMatch(compressionSource, /exporter\.(status|error)/);
  assert.doesNotMatch(compressionSource, /outputFileType|outputURL|cancelExport|@unchecked\s+Sendable/);
  assert.match(compressionSource, /compressedBytes\s*>\s*0/);
  assert.match(compressionSource, /removeItem\(at:\s*output\)/);
});

test("composer keeps plus, smile, text entry, and send/heart without top-level GIF/Buzz buttons", () => {
  assert.match(chatView, /SchoolDayChatComposer\(/);
  assert.match(chatView, /accessibilityIdentifier\("chat\.attachments\.toggle"\)/);
  assert.match(chatView, /accessibilityIdentifier\("chat\.smile\.toggle"\)/);
  assert.match(attachmentSupport, /action\("GIFs",\s*icon:/);
  assert.match(attachmentSupport, /action\("Buzz",\s*icon:/);
  assert.match(attachmentSupport, /action\("Photos",\s*icon:/);
  assert.match(attachmentSupport, /action\("Files",\s*icon:/);
  assert.match(attachmentSupport, /isSourceTypeAvailable\(\.camera\)/);
  assert.match(attachmentSupport, /max\(0, lastKeyboardHeight - keyboardHeight\)/);
  assert.match(attachmentSupport, /keyboardWillChangeFrameNotification/);
  assert.match(attachmentSupport, /struct ChatComposerAddMenu/);
  assert.doesNotMatch(compressionSource, /import\s+(PhotosUI|SwiftUI)/);
  assert.doesNotMatch(compressionSource, /CompactChat(PhotoVideo|Document)Picker/);
  assert.match(attachmentSupport, /ChatPhotoVideoPicker/);
  assert.match(attachmentSupport, /ChatDocumentPicker/);
  assert.equal((attachmentSupport.match(/private struct ChatPhotoVideoPicker/g) || []).length, 1);
  assert.equal((attachmentSupport.match(/private struct ChatDocumentPicker/g) || []).length, 1);
  assert.match(attachmentSupport, /\.frame\(width:\s*44,\s*height:\s*44\)/);

  const composerStart = chatView.indexOf("private struct SchoolDayChatComposer");
  const composerEnd = chatView.indexOf("private var composerHeaderStrip", composerStart);
  const composer = chatView.slice(composerStart, composerEnd > composerStart ? composerEnd : composerStart + 5000);
  assert.doesNotMatch(composer, /Text\("GIF"\)/);
  assert.doesNotMatch(composer, /Button\(action:\s*onBuzz\)/);
});
