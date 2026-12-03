'use strict';
const jibo = require('jibo');
const BeSkill = require('@be/be-framework').BeSkill;
const createWordMatchSkill = require('./screen');

const STORE_KEY = 'wordmatch.jibo.state.v1';

function loadState() {
    try { return JSON.parse(global.localStorage.getItem(STORE_KEY)) || {}; }
    catch (e) { return {}; }
}

function saveState(state) {
    try { global.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
}

module.exports = createWordMatchSkill({
    BeSkill: BeSkill,
    jibo: jibo,
    loadState: loadState,
    saveState: saveState,
    speak: function (skill, text) {
        try {
            if (skill.speaking) return;
            skill.speaking = true;
            Promise.resolve(jibo.tts.speak(text)).catch(function () {}).then(function () {
                skill.speaking = false;
            });
        } catch (e) { skill.speaking = false; }
    },
    stopSpeech: function (skill) {
        if (!skill.speaking) return Promise.resolve();
        skill.speaking = false;
        try { return Promise.resolve(jibo.tts.stop()).catch(function () {}); }
        catch (e) { return Promise.resolve(); }
    }
});
