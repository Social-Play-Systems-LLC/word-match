'use strict';
/*
 * Word Match for Phoenix. Host adapter only: the rules live in rules.js and
 * the face lives in screen.js, the same game as the 5x1 build, including
 * the Exit thank-you screen. Speech ownership and saved data follow the
 * Phoenix skill cookbook: only stop our own utterance, and keep the save
 * file in dataRoot rather than shared localStorage.
 */
var fs = require('fs');
var path = require('path');
var createWordMatchSkill = require('./screen');

module.exports = function (context, releaseFocus) {
    var jibo = context.services.jibo;
    var stateFile = context.dataRoot ? path.join(context.dataRoot, 'word-match-state.json') : null;
    var memory = {};

    function loadState() {
        if (!stateFile) return memory;
        try {
            var stat = fs.lstatSync(stateFile);
            if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 4096) return memory;
            var data = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
            if (!data || typeof data !== 'object') return memory;
            memory = { bestCleared: data.bestCleared | 0, bestTimeMs: data.bestTimeMs | 0 };
            return memory;
        } catch (e) {
            return memory;
        }
    }

    function saveState(state) {
        memory = { bestCleared: state.bestCleared | 0, bestTimeMs: state.bestTimeMs | 0 };
        if (!stateFile) return;
        try {
            var temporary = stateFile + '.new';
            fs.writeFileSync(temporary, JSON.stringify(memory), { mode: 384 });
            fs.renameSync(temporary, stateFile);
        } catch (e) { /* a missed save must never break the game */ }
    }

    function speak(skill, text) {
        if (!skill.ready || skill.speaking) return;
        var api = jibo.embodied.speech;
        var engine = jibo.embodied._embodied.speech;
        if (engine.active || engine.unresolved.size || jibo.tts.isTalking ||
            jibo.embodied.listen.getActiveMode() !== null) return;
        var promise = api.speak(text, { disableAutoRules: true, dispatchComplete: 'TTS' });
        var session = engine.active;
        if (!session) engine.unresolved.forEach(function (item) { session = item; });
        skill.speaking = session;
        Promise.resolve(promise).then(function () {
            if (skill.speaking === session) skill.speaking = null;
        }, function () {
            if (skill.speaking === session) skill.speaking = null;
        });
    }

    function stopSpeech(skill) {
        var mine = skill.speaking;
        var engine = jibo.embodied._embodied.speech;
        var foreign = false;
        if (!mine) return Promise.resolve();
        engine.unresolved.forEach(function (session) { if (session !== mine) foreign = true; });
        if (foreign || (engine.active && engine.active !== mine)) {
            return Promise.reject(new Error('wordmatch_speech_busy'));
        }
        skill.speaking = null;
        return Promise.resolve(jibo.embodied.speech.stop());
    }

    var Skill = createWordMatchSkill({
        BeSkill: context.services.Be.BeSkill,
        jibo: jibo,
        loadState: loadState,
        saveState: saveState,
        speak: speak,
        stopSpeech: stopSpeech,
        releaseFocus: releaseFocus
    });

    return new Skill({ assetPack: require('./app.json').name, rootPath: context.appRoot });
};
