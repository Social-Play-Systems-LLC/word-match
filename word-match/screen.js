'use strict';
/*
 * Word Match on Jibo's 1280x720 face. The rules live in game.js.
 * A tap places the word on a clue. Jibo has no drag gesture for this view.
 */
var timers = require('timers');
var Game = require('./game');
var drawThanks = require('./thanks');

module.exports = function createWordMatchSkill(env) {
    var BeSkill = env.BeSkill;
    var jibo = env.jibo;

    class WordMatchSkill extends BeSkill {
        constructor(config) {
            super(config);
            this.view = null;
            this.ready = false;
            this.generation = 0;
            this.closing = null;
            this.leaving = false;
            this.thanks = false;
            this.thanksUntil = 0;
            this.thanksTimer = null;
            this.thanksLayer = null;
            this.unlisten = [];
            this.tickTimer = null;
            this.run = null;
            this.phase = 'ready';
            this.clockOn = false;
            this.startedAt = 0;
            this.remaining = Game.TIME_MS;
            this.bestCleared = 0;
            this.bestTimeMs = 0;
            this.loadBests();
        }

        loadBests() {
            var saved = (env.loadState && env.loadState()) || {};
            this.bestCleared = saved.bestCleared > 0 ? saved.bestCleared : 0;
            this.bestTimeMs = saved.bestTimeMs > 0 ? saved.bestTimeMs : 0;
        }

        persist() {
            if (!env.saveState) return;
            try {
                env.saveState({ bestCleared: this.bestCleared, bestTimeMs: this.bestTimeMs });
            } catch (e) { /* storage must not break the round */ }
        }

        say(text) {
            if (!env.speak) return;
            try { env.speak(this, text); } catch (e) { /* speech is a bonus */ }
        }

        newRun() {
            this.run = Game.createRun(Math.random);
            this.phase = 'ready';
            this.clockOn = false;
            this.startedAt = 0;
            this.remaining = Game.TIME_MS;
        }

        currentRound() {
            return this.run.rounds[this.run.index];
        }

        timeText() {
            return (Math.max(0, this.remaining) / 1000).toFixed(1);
        }

        setPos(id, x, y) {
            if (!this.view) return;
            var c = this.view.getComponentById(id);
            if (!c) return;
            if (typeof c.setTargetPosition === 'function') c.setTargetPosition(x, y, true);
        }

        showPart(id, x, y, on) {
            this.setPos(id, x, y);
            if (!this.view) return;
            var c = this.view.getComponentById(id);
            if (c && c.display) c.display.visible = on;
        }

        setLabel(id, text) {
            if (!this.view) return;
            var c = this.view.getComponentById(id);
            if (c && c.text !== text) c.text = text;
        }

        showRound() {
            if (this.thanks) return;
            var round = this.currentRound();
            var best = this.bestCleared + '/10';
            if (this.bestTimeMs) best += '  ' + (this.bestTimeMs / 1000).toFixed(1) + 's';
            this.setLabel('status', 'Time ' + this.timeText() + 's    Round ' +
                Math.min(this.run.index + 1, Game.ROUNDS) + '/' + Game.ROUNDS + '    Best ' + best);
            this.setLabel('word', round ? round.word : '');
            for (var i = 0; i < 5; i++) {
                var clue = round && round.options[i];
                this.setLabel('clue' + i + 'Label', clue || '');
            }
        }

        startClock() {
            if (this.clockOn) return;
            this.clockOn = true;
            this.phase = 'playing';
            this.startedAt = Date.now();
            this.remaining = Game.TIME_MS;
        }

        noteBest() {
            if (this.run.cleared > this.bestCleared) this.bestCleared = this.run.cleared;
            if (this.run.cleared === Game.ROUNDS && this.startedAt) {
                var elapsed = Date.now() - this.startedAt;
                if (elapsed < 0) elapsed = 0;
                if (elapsed > Game.TIME_MS) elapsed = Game.TIME_MS;
                if (!this.bestTimeMs || elapsed < this.bestTimeMs) this.bestTimeMs = elapsed;
            }
            this.persist();
        }

        win() {
            this.phase = 'won';
            this.clockOn = false;
            this.noteBest();
            this.setLabel('message', 'You matched all 10. Tap Again for a new clock.');
            this.say('You matched all ten.');
            this.showRound();
        }

        lose() {
            if (this.phase === 'lost' || this.phase === 'won') return;
            this.phase = 'lost';
            this.clockOn = false;
            this.remaining = 0;
            this.noteBest();
            this.setLabel('message', 'Out of time at round ' + (this.run.cleared + 1) + '. Tap Again.');
            this.say('Out of time.');
            this.showRound();
        }

        pick(index) {
            if (this.thanks || !this.ready || this.phase === 'won' || this.phase === 'lost') return;
            var round = this.currentRound();
            if (!round) return;
            this.startClock();
            if (!Game.choiceIsCorrect(round, index)) {
                this.setLabel('message', 'Not that clue. Try another.');
                return;
            }
            this.run.cleared++;
            if (this.run.cleared >= Game.ROUNDS) {
                this.win();
                return;
            }
            this.run.index++;
            this.setLabel('message', 'Yes! Next word.');
            this.showRound();
        }

        startTick() {
            var self = this;
            this.tickTimer = timers.setInterval(function () {
                if (self.thanks) {
                    if (Date.now() >= self.thanksUntil) self.leave();
                    else {
                        self.fillThanks();
                        self.paintThanks();
                    }
                    return;
                }
                if (!self.clockOn || self.phase !== 'playing') return;
                self.remaining = Game.TIME_MS - (Date.now() - self.startedAt);
                if (self.remaining <= 0) {
                    self.lose();
                    return;
                }
                self.showRound();
            }, 100);
        }

        stopTick() {
            if (this.tickTimer) { timers.clearInterval(this.tickTimer); this.tickTimer = null; }
        }

        open() {
            if (this.view) {
                var again = this;
                this.close(function () {
                    if (!again.view) again.open();
                    else again.exit({ noElementsOfSurprise: true });
                });
                return;
            }
            this.leaving = false;
            this.thanks = false;
            this.thanksLayer = null;
            this.loadBests();
            this.newRun();
            var self = this;
            var views = jibo.face.views;
            var generation = ++this.generation;

            function label(id, text, x, y, size, color, width) {
                return {
                    type: 'Label', id: id, text: text, position: { x: x, y: y },
                    targetAnchor: { x: 0.5, y: 0.5 }, bounds: { width: width || 1160, height: Math.ceil(size * 1.4) },
                    style: {
                        fontFamily: 'Proxima Nova Soft', fontSize: size,
                        fill: color || '#FFFFFF', align: 'center', fontWeight: 'bold'
                    }
                };
            }
            function button(id, x, y, w, h, onTap) {
                return {
                    type: 'Button', id: id, assets: [], position: { x: x, y: y },
                    hitArea: { x: 0, y: 0, width: w, height: h },
                    action: {
                        type: views.ActionData.CALLBACK,
                        data: {
                            callback: function () {
                                if (!self.ready || views.currentView !== view || view.inputLocked) return;
                                onTap();
                            }
                        }
                    }
                };
            }

            var clues = [];
            var ys = [168, 242, 316, 390, 464];
            for (var i = 0; i < 5; i++) {
                (function (n) {
                    clues.push(button('clue' + n, 90, ys[n], 1100, 66, function () { self.pick(n); }));
                    clues.push(label('clue' + n + 'Label', '', 640, ys[n] + 33, 26, '#4A2C12', 1040));
                })(i);
            }

            var view = views.createView('View', {
                viewConfig: {
                    type: 'View', id: 'word-match', category: 'gui',
                    ignoreSwipeDown: true, transitionStageOnly: true
                },
                componentConfigs: [
                    label('status', '', 640, 36, 28, '#F7C4DE', 1200),
                    label('word', '', 640, 108, 48, '#4A2C12', 640),
                    label('message', 'Tap the clue that matches the word.', 640, 556, 26, '#FFE0B2', 1100),
                    label('logo1', '', 286, 900, 34, '#FFFFFF', 400),
                    label('logo2', '', 286, 900, 34, '#FFFFFF', 400),
                    label('thanksTitle', '', 900, 900, 34, '#FFFFFF', 520),
                    label('thanksBody', '', 900, 900, 24, '#E8F1FA', 520),
                    label('thanksUrl', '', 900, 900, 26, '#7FD4FF', 520),
                    label('thanksCopy', '', 620, 900, 20, '#C5D0DC', 760),
                    label('thanksHint', '', 1070, 900, 18, '#FFE082', 260)
                ].concat(clues, [
                    button('again', 70, 620, 280, 72, function () {
                        if (self.thanks) return;
                        self.newRun();
                        self.setLabel('message', 'New clock. Tap the matching clue.');
                        self.showRound();
                    }),
                    label('againLabel', 'Again', 210, 656, 32, '#FFFFFF', 260),
                    button('exit', 930, 620, 280, 72, function () { self.showThanks(); }),
                    label('exitLabel', 'Exit', 1070, 656, 32, '#FFFFFF', 260)
                ])
            });
            this.view = view;
            view.viewStateStacked = true;
            view.addAction(views.ActionData.CALLBACK, {
                callback: function () { self.leave(); }
            }, true, false, views.GESTURE.SWIPE_DOWN);

            views.changeView({
                addView: view, transitionOpen: views.TRANSITION.IN, transitionClose: views.TRANSITION.OUT
            }, function () {
                if (self.generation !== generation || self.view !== view || self.leaving) return;
                self.ready = true;
                [jibo.jetstream.events.hjHeard, jibo.system.events.touchOn].forEach(function (event) {
                    var go = function () { self.leave(); };
                    event.on(go);
                    self.unlisten.push(function () { event.off(go); });
                });
                self.startTick();
                self.showRound();
                self.say('Word Match. Tap the clue that matches the word. Ten rounds. Sixty seconds.');
            }, function () {
                if (self.generation === generation && self.view === view) self.leave();
            }, function () {
                if (self.generation !== generation || self.view !== view || self.leaving) return;
                var PIXI = global.PIXI;
                if (!PIXI) return;
                var bg = new PIXI.Graphics();
                bg.beginFill(0x2A1438);
                bg.drawRect(0, 0, 1280, 720);
                bg.endFill();
                view.stage.addChildAt(bg, 0);
                var plate = new PIXI.Graphics();
                plate.beginFill(0xFFC107);
                plate.drawRoundedRect(390, 72, 500, 74, 22);
                plate.endFill();
                view.stage.addChildAt(plate, 1);
                ys.forEach(function (y) {
                    var card = new PIXI.Graphics();
                    card.beginFill(0xFFF6E4);
                    card.drawRoundedRect(0, 0, 1100, 66, 16);
                    card.endFill();
                    view.getComponentById('clue' + ys.indexOf(y)).display.addChild(card);
                });
                ['again', 'exit'].forEach(function (id, i) {
                    var paint = new PIXI.Graphics();
                    paint.beginFill(i === 1 ? 0x6A4A78 : 0xE85D8C);
                    paint.drawRoundedRect(0, 0, 280, 72, 18);
                    paint.endFill();
                    view.getComponentById(id).display.addChild(paint);
                });
            });
        }

        showThanks() {
            if (this.thanks) {
                this.leave();
                return;
            }
            if (!this.view || this.leaving || this.closing) return;
            this.thanks = true;
            this.thanksUntil = Date.now() + 20000;
            this.clockOn = false;
            this.fillThanks();
            this.paintThanks();
            this.say('Thank you for playing.');
            var self = this;
            this.thanksTimer = timers.setTimeout(function () { self.leave(); }, 20000);
        }

        paintThanks() {
            var PIXI = global.PIXI;
            if (!PIXI || !this.view || !this.view.stage) return;
            if (!this.thanksLayer) {
                this.thanksLayer = new PIXI.Graphics();
                this.view.stage.addChild(this.thanksLayer);
            }
            var g = this.thanksLayer;
            if (typeof g.clear === 'function') g.clear();
            if (g.lineStyle) g.lineStyle(0, 0, 0);
            drawThanks(g);
            if (this.view.stage.setChildIndex && this.view.stage.children) {
                this.view.stage.setChildIndex(g, this.view.stage.children.length - 1);
            }
        }

        fillThanks() {
            var hide = ['status', 'word', 'message', 'againLabel'];
            var i;
            for (i = 0; i < hide.length; i++) {
                this.setLabel(hide[i], '');
                this.showPart(hide[i], 640, 900, false);
            }
            for (i = 0; i < 5; i++) {
                this.setLabel('clue' + i + 'Label', '');
                this.showPart('clue' + i, 90, 900, false);
                this.showPart('clue' + i + 'Label', 640, 900, false);
            }
            this.showPart('again', 70, 900, false);
            this.showPart('againLabel', 210, 900, false);
            this.showPart('exit', 930, 620, true);
            this.showPart('exitLabel', 1070, 656, true);
            this.setLabel('logo1', 'SOCIAL PLAY');
            this.setLabel('logo2', 'SYSTEMS');
            this.setLabel('thanksTitle', 'Thank you for playing!');
            this.setLabel('thanksBody', 'See more of our games at');
            this.setLabel('thanksUrl', 'SocialPlaySystems.com');
            this.setLabel('thanksCopy', '(c) 2026 Social Play Systems, LLC. All rights reserved.');
            this.setLabel('thanksHint', 'Tap Exit to leave');
            this.showPart('logo1', 286, 196, true);
            this.showPart('logo2', 286, 242, true);
            this.showPart('thanksTitle', 900, 118, true);
            this.showPart('thanksBody', 900, 168, true);
            this.showPart('thanksUrl', 900, 500, true);
            this.showPart('thanksCopy', 620, 568, true);
            this.showPart('thanksHint', 1070, 590, true);
        }

        leave() {
            if (this.thanksTimer) {
                timers.clearTimeout(this.thanksTimer);
                this.thanksTimer = null;
            }
            if (!this.view || this.leaving || this.closing) return;
            this.leaving = true;
            this.ready = false;
            this.clockOn = false;
            if (this.run) this.noteBest();
            this.exit({ noElementsOfSurprise: true });
        }

        destroy(done) { this.close(done); }

        close(done) {
            done = done || function () {};
            if (this.closing) { this.closing.then(function () { done(); }, done); return; }
            var self = this;
            var view = this.view;
            var views = jibo.face.views;
            this.ready = false;
            this.clockOn = false;
            this.generation++;
            this.stopTick();
            this.unlisten.splice(0).forEach(function (off) { off(); });
            this.thanksLayer = null;
            var silence = (env.stopSpeech ? env.stopSpeech(this) : null) || Promise.resolve();
            this.closing = silence.then(function () {
                return new Promise(function (resolve, reject) {
                    var finished = false;
                    var event = views.events.process;
                    var timer = timers.setTimeout(function () {
                        finish(new Error('wordmatch_close_timeout'));
                    }, 2500);
                    function finish(error) {
                        if (finished) return;
                        finished = true;
                        timers.clearTimeout(timer);
                        event.off(attempt);
                        if (error) reject(error); else resolve();
                    }
                    function attempt() {
                        if (finished) return;
                        if (!view || view.state === 'destroyed') { finish(); return; }
                        var process = views._viewProcess;
                        if (process && (process.active || (process.processQueue && process.processQueue.length))) return;
                        if (views.currentView !== view) { finish(new Error('wordmatch_view_covered')); return; }
                        views.changeView({ remove: true, transitionClose: views.TRANSITION.NONE }, function () {
                            if (view.state !== 'destroyed') { finish(new Error('wordmatch_view_retained')); return; }
                            finish();
                        }, function () { finish(new Error('wordmatch_view_close_failed')); });
                    }
                    event.on(attempt);
                    attempt();
                });
            }).then(function () {
                self.view = null;
                self.closing = null;
                if (env.releaseFocus) env.releaseFocus();
            });
            this.closing.then(function () { done(); }, done);
        }
    }
    return WordMatchSkill;
};
