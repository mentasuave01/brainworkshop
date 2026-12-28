# Audio System

The Brain Workshop audio system uses the Web Speech API for text-to-speech, with visual fallbacks.

## How It Works

1. **Text-to-Speech**: Uses the `SpeechSynthesis` API to speak letters, numbers, and NATO words
2. **Recordings**: Browsers without a voice play the recorded files in `public/sounds` instead
3. **Beep**: Used only when there is no recording either
4. **Text**: "Show sounds as text" in Settings displays each sound in the middle of the board

A new sound, a pause, or leaving the session stops the current one.

## Browser Compatibility

The Web Speech API is supported in:
- ✅ Chrome/Edge (excellent support)
- ✅ Safari (good support)
- ⚠️ Firefox (limited support, may use the recordings)

## Troubleshooting

### No Sound at All?
- Check your browser volume settings
- Make sure your system volume is not muted
- Try refreshing the page

### Want to Disable Audio?
Currently audio is always enabled, but you can mute:
- Your browser tab
- System volume
- Or modify `audioSystem.setEnabled(false)` in the code
