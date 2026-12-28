import { describe, expect, it } from 'bun:test';
import { startTrialTimer } from './trialTimer';

const run = (events: string[]) =>
    startTrialTimer({
        delay: 5,
        stimulusDuration: 15,
        timePerTrial: 40,
        onShow: () => events.push('show'),
        onHide: () => events.push('hide'),
        onEnd: () => events.push('end'),
    });

describe('startTrialTimer', () => {
    it('shows, hides, then ends the trial', async () => {
        const events: string[] = [];
        run(events);
        await Bun.sleep(80);
        expect(events).toEqual(['show', 'hide', 'end']);
    });

    it('does nothing more once cancelled', async () => {
        const events: string[] = [];
        const cancel = run(events);
        await Bun.sleep(10);
        cancel();
        await Bun.sleep(80);
        expect(events).toEqual(['show']);
    });
});
