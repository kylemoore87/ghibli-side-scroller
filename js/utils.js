export function lerp(start, end, factor) {
    return start + (end - start) * factor;
}

export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

export function randomRange(min, max) {
    return Math.random() * (max - min) + min;
}

export function randomInt(min, max) {
    return Math.floor(randomRange(min, max + 1));
}

export function distance3D(pos1, pos2) {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    const dz = pos1.z - pos2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

export function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export const GhibliColors = {
    deepPurple: 0x1a0a2e,
    softPink: 0xff9ecd,
    warmOrange: 0xffa366,
    goldenYellow: 0xffd700,
    softCream: 0xfff5e6,
    mossGreen: 0x7cb342,
    earthyBrown: 0x8d6e63,
    softGray: 0x9e9e9e,
    nebulaPink: 0xffb6c1,
    nebulaOrange: 0xffcc80,
    starWhite: 0xfff8e1,
    laserGold: 0xffb347,
    explosionYellow: 0xffe066,
    explosionOrange: 0xff9933,
    explosionPink: 0xffb3ba
};
