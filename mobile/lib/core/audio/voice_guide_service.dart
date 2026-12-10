import 'package:flutter_tts/flutter_tts.dart';

class VoiceGuideService {
  VoiceGuideService() : _tts = FlutterTts();

  final FlutterTts _tts;
  bool _initialized = false;
  bool _cancelled = false;
  double _speechRate = 0.42;

  double get speechRate => _speechRate;

  static List<String> parseInstructionSteps(String raw) {
    final lines = raw
        .split('\n')
        .map((line) => line.trim())
        .where((line) => line.isNotEmpty)
        .toList();
    if (lines.isEmpty && raw.trim().isNotEmpty) {
      return [raw.trim()];
    }
    return lines;
  }

  Future<void> _ensureInitialized() async {
    if (_initialized) return;
    await _tts.setLanguage('vi-VN');
    await _tts.setPitch(1.0);
    await _tts.setVolume(1.0);
    await _tts.setSpeechRate(_speechRate);
    await _tts.awaitSpeakCompletion(true);
    _initialized = true;
  }

  Future<void> setSpeechRate(double rate) async {
    _speechRate = rate;
    if (_initialized) {
      await _tts.setSpeechRate(rate);
    }
  }

  Future<void> speakSingle({
    required String text,
    required void Function(bool playing) onStateChanged,
  }) async {
    await stop();
    _cancelled = false;
    await _ensureInitialized();
    onStateChanged(true);
    try {
      await _tts.speak(_cleanForSpeech(text));
    } finally {
      if (!_cancelled) {
        onStateChanged(false);
      }
    }
  }

  Future<void> speakStepsSequentially({
    required List<String> steps,
    required void Function(int activeIndex) onStepChanged,
    required void Function() onCompleted,
    Duration pauseBetweenSteps = const Duration(seconds: 3),
  }) async {
    await stop();
    if (steps.isEmpty) return;

    _cancelled = false;
    await _ensureInitialized();

    for (var i = 0; i < steps.length; i++) {
      if (_cancelled) return;
      onStepChanged(i);

      final spokenText = 'Bước ${i + 1}. ${_cleanForSpeech(steps[i])}';
      await _tts.speak(spokenText);

      if (_cancelled) return;
      if (i < steps.length - 1) {
        await Future<void>.delayed(pauseBetweenSteps);
      }
    }

    if (!_cancelled) {
      onCompleted();
    }
  }

  Future<void> stop() async {
    _cancelled = true;
    await _tts.stop();
  }

  Future<void> dispose() async {
    _cancelled = true;
    await _tts.stop();
  }

  String _cleanForSpeech(String text) {
    // Bỏ số thứ tự đầu dòng ("1. ", "2) ") để tránh đọc lặp "Bước 1. 1."
    return text.replaceFirst(RegExp(r'^\d+[\.\)]\s*'), '').trim();
  }
}
