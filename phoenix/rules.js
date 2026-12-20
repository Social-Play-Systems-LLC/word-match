'use strict';
/*
 * Word Match rules for Jibo. Ten rounds, one 60 second clock.
 * Each round shows a word and five clues. One clue is the match.
 */
var WordMatch = (function () {
    var ROUNDS = 10;
    var TIME_MS = 60000;
    var PAIRS = [
        ['APPLE', 'A crunchy fruit that grows on trees'],
        ['BANANA', 'A long yellow fruit monkeys love'],
        ['ORANGE', 'A round citrus fruit and a color'],
        ['GRAPE', 'A tiny fruit that grows in bunches'],
        ['LEMON', 'A sour yellow fruit'],
        ['PEACH', 'A soft fuzzy fruit'],
        ['ROBOT', 'A machine that moves and helps people'],
        ['DANCE', 'Move your body to music'],
        ['MUSIC', 'Sounds that make a song'],
        ['SMILE', 'What your face does when you are happy'],
        ['HAPPY', 'How you feel on your birthday'],
        ['FRIEND', 'Someone you like to play with'],
        ['FAMILY', 'The people who love and live with you'],
        ['PUZZLE', 'A game you solve piece by piece'],
        ['LETTER', 'A, B, and C are each one of these'],
        ['BUBBLE', 'A round soap ball that floats and pops'],
        ['RAINBOW', 'Colors in the sky after rain'],
        ['SUNNY', 'Bright weather with no clouds'],
        ['OCEAN', 'A huge body of salty water'],
        ['RIVER', 'Water that flows to the sea'],
        ['MOUNTAIN', 'A very tall hill of rock'],
        ['FOREST', 'A place full of trees'],
        ['FLOWER', 'A plant with colorful petals'],
        ['GARDEN', 'Where flowers and vegetables grow'],
        ['TURTLE', 'A slow animal with a shell'],
        ['RABBIT', 'A hopping animal with long ears'],
        ['MONKEY', 'An animal that swings in trees'],
        ['PENGUIN', 'A bird that swims but cannot fly'],
        ['DOLPHIN', 'A smart animal that jumps in the sea'],
        ['KITTY', 'A baby cat'],
        ['PUPPY', 'A baby dog'],
        ['HORSE', 'An animal people ride'],
        ['TIGER', 'A big cat with stripes'],
        ['ZEBRA', 'A horse-like animal with stripes'],
        ['CASTLE', 'Where kings and queens live'],
        ['DRAGON', 'A pretend animal that breathes fire'],
        ['WIZARD', 'A person who does magic in stories'],
        ['PIRATE', 'A sailor who hunts for treasure'],
        ['TREASURE', 'Gold and jewels hidden away'],
        ['ROCKET', 'It flies astronauts to space'],
        ['PLANET', 'Earth is one of these'],
        ['STAR', 'A tiny light twinkling in the night sky'],
        ['MOON', 'It changes shape every night in the sky'],
        ['COMET', 'An icy space rock with a glowing tail'],
        ['SCHOOL', 'Where children go to learn'],
        ['TEACHER', 'A person who helps you learn'],
        ['BOOK', 'You read its pages'],
        ['PENCIL', 'You write and draw with it'],
        ['CRAYON', 'A colorful stick for drawing'],
        ['COOKIE', 'A sweet treat with chocolate chips'],
        ['PIZZA', 'A round food with cheese on top'],
        ['CAKE', 'A birthday treat with candles'],
        ['CANDY', 'A small sweet treat'],
        ['SOCCER', 'A game where you kick a ball into a goal'],
        ['TENNIS', 'A game with rackets and a net'],
        ['SWIM', 'What fish do in water'],
        ['JUMP', 'Leap up off the ground'],
        ['SING', 'Make music with your voice'],
        ['STORY', 'A tale you read or tell'],
        ['MOVIE', 'A story you watch on a screen'],
        ['CAMERA', 'It takes pictures'],
        ['GUITAR', 'An instrument with strings you strum'],
        ['PIANO', 'An instrument with black and white keys'],
        ['DRUM', 'An instrument you hit to make a beat'],
        ['VIOLIN', 'An instrument you play with a bow'],
        ['WINTER', 'The cold season with snow'],
        ['SUMMER', 'The warm season for swimming'],
        ['AUTUMN', 'The season when leaves fall'],
        ['SPRING', 'The season when flowers bloom'],
        ['SNOW', 'White flakes that fall in winter'],
        ['BEACH', 'Sandy place by the ocean'],
        ['ISLAND', 'Land with water all around it'],
        ['BRIDGE', 'It helps you cross over water'],
        ['TRAIN', 'It travels on rails'],
        ['AIRPLANE', 'It has wings and carries people through the sky'],
        ['BICYCLE', 'A two-wheeled ride you pedal'],
        ['BOAT', 'It floats and sails on water'],
        ['HOUSE', 'A building where people live'],
        ['WINDOW', 'You look through it in a wall'],
        ['DOOR', 'You open it to enter a room'],
        ['KITCHEN', 'The room where food is cooked'],
        ['BEDROOM', 'The room where you sleep'],
        ['MORNING', 'The start of a new day'],
        ['EVENING', 'The time when the sun goes down']
    ];

    function shuffle(items, random) {
        for (var i = items.length - 1; i > 0; i--) {
            var j = Math.floor(random() * (i + 1));
            var tmp = items[i];
            items[i] = items[j];
            items[j] = tmp;
        }
        return items;
    }

    function createRun(random) {
        random = random || Math.random;
        var pool = [];
        for (var p = 0; p < PAIRS.length; p++) {
            pool.push({ word: PAIRS[p][0], clue: PAIRS[p][1] });
        }
        shuffle(pool, random);
        var rounds = [];
        for (var i = 0; i < ROUNDS; i++) {
            var item = pool[i];
            var options = [item.clue];
            var guard = 0;
            while (options.length < 5 && guard < 80) {
                guard++;
                var other = pool[Math.floor(random() * pool.length)];
                if (other.word === item.word || other.clue === item.clue) continue;
                if (options.indexOf(other.clue) !== -1) continue;
                options.push(other.clue);
            }
            shuffle(options, random);
            rounds.push({ word: item.word, clue: item.clue, options: options });
        }
        return { rounds: rounds, index: 0, cleared: 0 };
    }

    function choiceIsCorrect(round, choice) {
        if (!round || choice < 0 || choice >= round.options.length) return false;
        return round.options[choice] === round.clue;
    }

    return {
        ROUNDS: ROUNDS,
        TIME_MS: TIME_MS,
        BANK: PAIRS.length,
        createRun: createRun,
        choiceIsCorrect: choiceIsCorrect
    };
})();

if (typeof module !== 'undefined') module.exports = WordMatch;
