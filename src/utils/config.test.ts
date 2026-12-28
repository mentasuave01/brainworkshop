import { describe, expect, it } from 'bun:test';
import { DEFAULT_CONFIG } from '../types';
import { normalizeConfig } from './config';

describe('normalizeConfig', () => {
    it('replaces missing and invalid numbers with the defaults', () => {
        expect(normalizeConfig(undefined)).toEqual(DEFAULT_CONFIG);
        for (const bad of [NaN, null, undefined, 'x']) {
            expect(normalizeConfig({ trialsPerSession: bad as any }).trialsPerSession).toBe(20);
        }
    });

    it('keeps numbers within their limits', () => {
        expect(normalizeConfig({ trialsPerSession: -1 }).trialsPerSession).toBe(10);
        expect(normalizeConfig({ trialsPerSession: 5000 }).trialsPerSession).toBe(50);
    });

    it('leaves a blank gap between stimuli', () => {
        const config = normalizeConfig({ timePerTrial: 1000, stimulusDuration: 2000 });
        expect(config.stimulusDuration).toBe(800);
    });

    it('never lets the lower threshold pass the upper one', () => {
        expect(normalizeConfig({ increaseThreshold: 60, maintainThreshold: 90 }).maintainThreshold).toBe(60);
    });

    it('turns sound sets that never played into letters', () => {
        expect(normalizeConfig({ soundSets: ['piano'] }).soundSets).toEqual(['letters']);
        expect(normalizeConfig({ soundSets: ['nato', 'letters'] }).soundSets).toEqual(['nato']);
    });
});
