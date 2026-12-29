# Brain Workshop - TypeScript + Solid.js

A modern web-based port of Brain Workshop, an N-Back training application for cognitive enhancement. Built with TypeScript and Solid.js, this version runs entirely in the browser.

## Features

### Game Modes

- **Dual N-Back**: Match position and sound (default mode)
- **Triple N-Back**: Match position, color, and sound
- **Quad N-Back**: Match position, sound, color, and shape

Position, audio, combination and arithmetic modes are partly built and hidden until they are finished
(see `PLAYABLE_MODES` in `src/types/index.ts`).

### Core Features

- **Automatic or fixed level**: Let your results move the level, or stay at one
- **Multiple Profiles**: Each with its own level, settings and history
- **Statistics**: Daily progress, average score by type, session history, and export of every session (TSV)
- **Jaeggi and Standard scoring**
- **Light and dark themes**, on desktop and mobile
- **Installable**: Works as an app on Android, iPhone and desktop, also offline
- **Local Storage**: All data saved in browser localStorage (no server required)

## Getting Started

### Prerequisites

- [Bun](https://bun.sh) installed on your system

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd brainworkshop

# Install dependencies
bun install

# Start development server
bun run dev
```

The application will be available at `http://localhost:3000`

### Building for Production

```bash
# Build the application
bun run build

# Preview the production build
bun run preview
```

## How to Play

### Controls

- **A**: Position match
- **L**: Sound match
- **F**: Color match (Triple and Quad)
- **J**: Shape match (Quad)
- **ESC**: Pause or resume
- **Enter**: Start, or play again

On touch screens, tap the answer buttons.

### Gameplay

1. Choose a mode and a level
2. Press "Start"
3. Watch and listen to each stimulus
4. Answer when something is the same as N trials ago. The first N trials have nothing to match yet
5. See your score, and what it means for your level

### Level Adjustment

With an automatic level (1 to 9):

- **Score ≥ 80%**: The level goes up
- **Score 50-79%**: The level stays
- **Three scores < 50%**: The level goes down

These numbers can be changed under Settings > Advanced.

## Install as an App

- **Android and desktop** (Chrome, Edge): Press "Install app" on the home screen
- **iPhone and iPad**: Open the site, tap Share, then "Add to Home Screen"

The app opens offline after the first visit. Installing needs HTTPS, or `localhost` during development.
Offline support is only part of the production build (`bun run build`, then `bun run preview`).
When you replace an icon, sound or music file, change the `CACHE` name in `public/sw.js`.

## Project Structure

```
brainworkshop/
├── src/
│   ├── components/        # UI components
│   │   ├── TitleScreen.tsx
│   │   ├── GameBoard.tsx
│   │   ├── ResultScreen.tsx
│   │   ├── Settings.tsx
│   │   ├── StatisticsScreen.tsx
│   │   └── ProfileManager.tsx
│   ├── stores/            # Solid.js stores for state management
│   │   └── gameStore.ts
│   ├── types/             # TypeScript type definitions
│   │   └── index.ts
│   ├── utils/             # Utility functions
│   │   ├── gameEngine.ts  # Core game logic and n-back algorithm
│   │   ├── config.ts      # Setting limits and repair of stored settings
│   │   ├── history.ts     # Statistics and export
│   │   ├── trialTimer.ts  # Timing of a single trial
│   │   └── audioSystem.ts # Audio/speech synthesis
│   ├── App.tsx            # Main application component
│   └── index.tsx          # Application entry point
├── public/                # Static assets
├── index.html             # HTML template
├── vite.config.ts         # Vite configuration
├── tsconfig.json          # TypeScript configuration
└── package.json           # Project dependencies
```

## Technical Details

### Technologies Used

- **TypeScript**: Type-safe development
- **Solid.js**: Reactive UI framework
- **Vite**: Fast development and build tool
- **Web Speech API**: Text-to-speech for audio cues
- **Web Audio API**: Sound effects and feedback
- **LocalStorage API**: Data persistence

### Key Algorithms

#### N-Back Trial Generation

The game generates random sequences with controlled match patterns:
- Standard: ~25% match probability per modality, with at least one match each
- Jaeggi: Exactly 4 matches per modality; position and sound share 2 of them
- Sessions get longer with the level, as in the original: 20 + n trials in Jaeggi mode and 20 + n² in
  Standard mode. The 20 is the "Base trials per session" setting

#### Scoring System

- **Standard**: Hits / (hits + misses + false alarms), over all modalities together
- **Jaeggi**: For each modality, the average of the share of matches found and the share of
  non-matches left alone. The lowest modality is the session score, and finding no match scores 0

Doing nothing, or answering on every trial, never passes in either mode.

#### Adaptive Level Adjustment

Tracks performance across sessions with a "three strikes" system for decreases:
- Maintains strike count between sessions
- Resets on level increase or decrease
- Considers configurable thresholds

## Configuration

Default configuration can be modified in `src/types/index.ts`:

```typescript
export const DEFAULT_CONFIG: GameConfig = {
  trialsPerSession: 20, // base number, sessions add n (Jaeggi) or n² (Standard)
  timePerTrial: 3000, // milliseconds
  increaseThreshold: 80, // percentage
  maintainThreshold: 50, // percentage
  decreaseStrikes: 3,
  // ... more options
};
```

## Future Enhancements

- [ ] Finish the hidden game modes
- [ ] Crab Back, multi-stimulus and interference trials
- [ ] More sound sets (piano, Morse)

## Development

```bash
bun test          # run the tests
bunx tsc --noEmit # check the types
```

### Adding a New Game Mode

1. Add the mode to the `GameMode` type in `src/types/index.ts`
2. Add configuration to `GAME_MODE_CONFIGS`
3. Update `generateTrials()` in `src/utils/gameEngine.ts` to handle the new mode
4. Update `calculateSessionScore()` if needed
5. Add UI controls in `GameBoard.tsx` if new input methods are required

### State Management

The application uses Solid.js stores for reactive state management:
- `gameStore`: Current game state, session, trials
- `gameActions`: Actions to modify the game state

All state changes trigger reactive updates in the UI.

### Audio System

The audio system uses the Web Speech API for text-to-speech:
- Speaks letters, numbers, NATO phonetic alphabet
- Plays beep sounds for feedback
- Can be enabled/disabled

## Credits

This is a TypeScript + Solid.js port of the original [Brain Workshop](https://github.com/brain-workshop/brainworkshop) application.

The n-back task is based on research by Jaeggi et al. on working memory training.

## License

MIT License - feel free to use and modify as needed.

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## Notes

- All data is stored in browser localStorage
- No server or backend required
- Compatible with modern browsers supporting Web Speech API
