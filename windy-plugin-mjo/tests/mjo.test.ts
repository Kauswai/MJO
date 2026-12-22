import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// src/behaviour.ts uses extensionless relative imports for Rollup/TS; resolve them to .ts under Node.
registerHooks({
    resolve(specifier, context, nextResolve) {
        try {
            return nextResolve(specifier, context);
        } catch (err) {
            if (specifier.startsWith('.') && !specifier.endsWith('.ts')) {
                return nextResolve(`${specifier}.ts`, context);
            }
            throw err;
        }
    },
});

const {
    amplitude,
    buildTimeline,
    convectionLon,
    isActive,
    memberPhaseShares,
    phaseOf,
} = await import('../src/mjo.ts');
const { classifySpeed, detectCpcEnso, detectCpcKelvin } = await import('../src/behaviour.ts');

test('phaseOf maps standard Wheeler-Hendon octants', () => {
    assert.equal(phaseOf(-2, -0.5), 1);
    assert.equal(phaseOf(-0.5, -2), 2);
    assert.equal(phaseOf(0.5, -2), 3);
    assert.equal(phaseOf(2, -0.5), 4);
    assert.equal(phaseOf(2, 0.5), 5);
    assert.equal(phaseOf(0.5, 2), 6);
    assert.equal(phaseOf(-0.5, 2), 7);
    assert.equal(phaseOf(-2, 0.5), 8);
});

test('amplitude and activity threshold', () => {
    assert.equal(amplitude(3, 4), 5);
    assert.equal(isActive(0.6, 0.7), false);
    assert.equal(isActive(0.6, 0.8), true);
});

test('convectionLon keeps values in [-180, 180)', () => {
    for (let deg = 0; deg < 360; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        const lon = convectionLon(Math.cos(rad) * 2, Math.sin(rad) * 2);
        assert.ok(lon >= -180 && lon < 180, `out of range: ${lon}`);
    }
});

test('buildTimeline attaches memberNames for forecast days', () => {
    const timeline = buildTimeline({
        version: 1,
        generated: '2026-12-20T00:00Z',
        analysis: { source: 'test', olrFilledFrom: null, days: [{ d: '2026-12-19', x: 1, y: 0 }] },
        bom: { source: 'test', days: [] },
        forecast: {
            model: 'ECMWF ENS',
            init: '2026-12-20T00:00Z',
            dates: ['2026-12-20'],
            memberNames: ['ens01', 'ens02'],
            members: [[[1.2, 0.2]], [[-0.2, 0.2]]],
            mean: [[0.5, 0.2]],
        },
    });
    assert.equal(timeline.length, 2);
    assert.deepEqual(timeline[1].memberNames, ['ens01', 'ens02']);
    const shares = memberPhaseShares(timeline[1].members || []);
    assert.equal(shares.weak, 0.5);
});

test('classifySpeed classifies canonical MJO motion regimes', () => {
    assert.equal(classifySpeed(9, 0.7), 'weak');
    assert.equal(classifySpeed(-4, 1.5), 'retrograding');
    assert.equal(classifySpeed(1, 1.5), 'stalling');
    assert.equal(classifySpeed(4.5, 1.5), 'slow');
    assert.equal(classifySpeed(9, 1.5), 'typical');
    assert.equal(classifySpeed(15, 1.5), 'fast');
});

test('detectCpcKelvin ignores negated mentions', () => {
    assert.equal(detectCpcKelvin('No Kelvin wave activity is expected this week.'), false);
    assert.equal(detectCpcKelvin('There is a lack of Kelvin wave forcing over the Pacific.'), false);
    assert.equal(detectCpcKelvin('An active Kelvin wave is crossing the Indian Ocean.'), true);
});

test('detectCpcEnso ignores neutral, watch, and post-decay phrasing', () => {
    assert.equal(detectCpcEnso('ENSO-neutral conditions are present following the decay of La Niña.'), null);
    assert.equal(detectCpcEnso('An El Niño watch is in effect with rising odds next season.'), null);
    assert.equal(detectCpcEnso('A weak La Niña is expected to continue through winter.'), 'La Niña');
    assert.equal(detectCpcEnso('Ongoing El Niño conditions continue across the equatorial Pacific.'), 'El Niño');
});
