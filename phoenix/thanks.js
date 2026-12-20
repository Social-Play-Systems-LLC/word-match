'use strict';

var QR_SITE = [
    '0000000000000000000000000000000',
    '0111111101111100110011011111110',
    '0100000101000001100000010000010',
    '0101110100011111100110010111010',
    '0101110101101000011011010111010',
    '0101110100100110000110010111010',
    '0100000100101101000011010000010',
    '0111111101010101010101011111110',
    '0000000001011011001101000000000',
    '0101101110101011011110010010110',
    '0100001011000100110011011100010',
    '0110010110101101100001001101100',
    '0001101011001111100111101100010',
    '0100011111001000001010000011000',
    '0000100011110110001110011001110',
    '0010100101101101000110101101110',
    '0110010000010110110100011100100',
    '0011001101000000100100100110100',
    '0000110001001110100001001011100',
    '0101101100110000110000101001000',
    '0000011000111100111100110001000',
    '0011001100111110111101111111000',
    '0000000001010011011101000111110',
    '0111111101100010011111010110100',
    '0100000101101000110101000110110',
    '0101110100101001101001111101100',
    '0101110101101011111111100110010',
    '0101110101100100011010001001010',
    '0100000100010000010001111010100',
    '0111111101110100100011100010100',
    '0000000000000000000000000000000'
];

function ink(g) {
    if (g.lineStyle) g.lineStyle(0, 0, 0);
}

function drawFigure(g, x, y, color, dress) {
    ink(g);
    g.beginFill(color);
    g.drawCircle(x, y - 54, 13);
    g.endFill();
    g.beginFill(color);
    if (dress) {
        g.drawRoundedRect(x - 14, y - 38, 28, 16, 8);
        g.endFill();
        g.beginFill(color);
        g.moveTo(x - 16, y - 24);
        g.lineTo(x + 16, y - 24);
        g.lineTo(x + 24, y + 14);
        g.lineTo(x - 24, y + 14);
        g.endFill();
        g.beginFill(color);
        g.drawRoundedRect(x - 12, y + 12, 8, 16, 3);
        g.drawRoundedRect(x + 4, y + 12, 8, 16, 3);
        g.endFill();
        return;
    }
    g.drawRoundedRect(x - 15, y - 38, 30, 34, 10);
    g.endFill();
    g.beginFill(color);
    g.drawRoundedRect(x - 13, y - 4, 9, 32, 4);
    g.drawRoundedRect(x + 4, y - 4, 9, 32, 4);
    g.endFill();
}

function drawSpsLogo(g, x, y, w, h) {
    ink(g);
    g.beginFill(0x050505);
    g.drawRoundedRect(x, y, w, h, 28);
    g.endFill();
    if (g.lineStyle) g.lineStyle(4, 0x1A1A1A, 1);
    g.drawRoundedRect(x, y, w, h, 28);
    ink(g);
    var marks = [
        { dress: false, color: 0xFFFFFF },
        { dress: true, color: 0xFFFFFF },
        { dress: false, color: 0x2196F3 },
        { dress: true, color: 0xF06292 },
        { dress: false, color: 0xFFFFFF },
        { dress: false, color: 0xFFFFFF }
    ];
    var gap = 68;
    var start = x + w / 2 - (marks.length - 1) * gap / 2;
    var i;
    for (i = 0; i < marks.length; i++) {
        drawFigure(g, start + i * gap, y + 300, marks[i].color, marks[i].dress);
    }
}

function drawQr(g, x, y, cell) {
    var n = QR_SITE.length;
    var pad = 16;
    ink(g);
    g.beginFill(0xFFFFFF);
    g.drawRoundedRect(x - pad, y - pad, n * cell + pad * 2, n * cell + pad * 2, 12);
    g.endFill();
    g.beginFill(0x111111);
    var row;
    var col;
    for (row = 0; row < n; row++) {
        for (col = 0; col < n; col++) {
            if (QR_SITE[row].charAt(col) === '1') g.drawRect(x + col * cell, y + row * cell, cell, cell);
        }
    }
    g.endFill();
}

function drawThanks(g) {
    ink(g);
    g.beginFill(0x071422);
    g.drawRect(0, 0, 1280, 720);
    g.endFill();
    g.beginFill(0x102033);
    g.drawRect(0, 0, 1280, 8);
    g.endFill();
    drawSpsLogo(g, 48, 78, 476, 470);
    drawQr(g, 776, 210, 7);
}

module.exports = drawThanks;
