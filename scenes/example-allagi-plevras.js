/* Έτοιμο παράδειγμα που φαίνεται στο μενού «Παραδείγματα»: ο νέος χρήστης βλέπει αμέσως τι βγάζει το εργαλείο.
   Ουδέτερες ομάδες (Ομάδα Α / Ομάδα Β), χωρίς ονόματα παικτών.
   Δείχνει: πάσες, κινήσεις χωρίς μπάλα, ντρίμπλα, ψηλή μπάλα, ζώνη, ζουμ της κάμερας, τονισμένο παίκτη.
   Αν το αλλάξεις, ανέβασε το version κατά 1 (αντικαθιστά το αποθηκευμένο αντίγραφο στις συσκευές). */
(function () {
  (window.SCENES = window.SCENES || []).push({
    key: 'example-allagi-plevras',
    name: 'Παράδειγμα: αλλαγή πλευράς',
    lang: 'el', family: 'switch-of-play',   // ίδια φάση στα αγγλικά: scenes/example-switch-of-play.js
    version: 1,
    data: {
      title: 'Ανάπτυξη και αλλαγή πλευράς',
      subtitle: 'Ομάδα Α – Ομάδα Β · Παράδειγμα',
      brand: 'Playbook',
      holdScale: 0.6,
      teams: {
        home: { name: 'Ομάδα Α', color: '#13a052', stroke: '#ffffff', text: '#ffffff' },
        away: { name: 'Ομάδα Β', color: '#c8102e', stroke: '#ffffff', text: '#ffffff' }
      },
      card: {
        show: true, duration: 4, number: '',
        kicker: 'ΠΑΡΑΔΕΙΓΜΑ · ΟΜΑΔΑ Α – ΟΜΑΔΑ Β',
        title: 'Ανάπτυξη και\nαλλαγή πλευράς',
        text: 'Η Ομάδα Α τραβά την πίεση στη μία πλευρά και επιτίθεται στην άλλη.'
      },
      players: [
        { id: 'h1', team: 'home', label: '1', name: '' },
        { id: 'h2', team: 'home', label: '2', name: '' },
        { id: 'h4', team: 'home', label: '4', name: '' },
        { id: 'h5', team: 'home', label: '5', name: '' },
        { id: 'h3', team: 'home', label: '3', name: '', highlight: true },
        { id: 'h6', team: 'home', label: '6', name: '' },
        { id: 'h8', team: 'home', label: '8', name: '' },
        { id: 'h10', team: 'home', label: '10', name: '' },
        { id: 'h7', team: 'home', label: '7', name: '' },
        { id: 'h9', team: 'home', label: '9', name: '' },
        { id: 'h11', team: 'home', label: '11', name: '' },
        { id: 'a1', team: 'away', label: '1', name: '' },
        { id: 'a2', team: 'away', label: '2', name: '' },
        { id: 'a4', team: 'away', label: '4', name: '' },
        { id: 'a5', team: 'away', label: '5', name: '' },
        { id: 'a3', team: 'away', label: '3', name: '' },
        { id: 'a7', team: 'away', label: '7', name: '' },
        { id: 'a6', team: 'away', label: '6', name: '' },
        { id: 'a8', team: 'away', label: '8', name: '' },
        { id: 'a11', team: 'away', label: '11', name: '' },
        { id: 'a9', team: 'away', label: '9', name: '' },
        { id: 'a10', team: 'away', label: '10', name: '' }
      ],
      steps: [
        {
          caption: 'Η Ομάδα Α βγαίνει από πίσω. Η Ομάδα Β περιμένει σε 4-4-2, με τους δύο επιθετικούς ψηλά.',
          camera: 'full', hold: 3, ball: 'h1',
          positions: {
            h1: [5, 34], h4: [17, 45], h5: [17, 23], h2: [30, 61], h3: [30, 7], h6: [28, 34],
            h8: [42, 47], h10: [42, 21], h7: [62, 61], h9: [64, 34], h11: [62, 7],
            a1: [100, 34], a2: [76, 13], a4: [77, 28], a5: [77, 40], a3: [76, 55],
            a7: [57, 12], a6: [56, 28], a8: [56, 40], a11: [57, 56], a9: [40, 40], a10: [40, 27]
          },
          arrows: [], zones: []
        },
        {
          caption: 'Πάσα στον δεξί στόπερ. Ο επιθετικός της Β πιέζει και του κλείνει την πάσα προς τα μέσα.',
          duration: 1.6, hold: 2.5, ball: 'h4',
          positions: { a9: [25, 43], a10: [31, 31] },
          arrows: [
            { type: 'pass', from: 'h1', to: 'h4' },
            { type: 'run', from: 'a9', to: 'a9' },
            { type: 'run', from: 'a10', to: 'a10' }
          ],
          zones: []
        },
        {
          caption: 'Η μπάλα πάει στον δεξιό μπακ. Ο αριστερός μέσος της Β βγαίνει πάνω του και όλη η Ομάδα Β γέρνει προς αυτή την πλευρά.',
          duration: 1.8, hold: 3, ball: 'h2',
          positions: {
            h2: [32, 60], a11: [40, 58],
            a8: [51, 46], a6: [51, 34], a7: [54, 22],
            a3: [70, 58], a5: [72, 45], a4: [73, 34], a2: [74, 22]
          },
          arrows: [
            { type: 'pass', from: 'h4', to: 'h2' },
            { type: 'run', from: 'a11', to: 'a11' }
          ],
          zones: []
        },
        {
          caption: 'Ο κεντρικός μέσος κατεβαίνει, παίρνει την μπάλα και σηκώνει το κεφάλι: η αντίθετη πλευρά είναι άδεια.',
          duration: 1.8, hold: 3, ball: 'h8', ballTiming: [0.4, 0.9],
          positions: { h8: [38, 52], a8: [46, 49] },
          arrows: [
            { type: 'run', from: 'h8', to: 'h8', curve: 2 },
            { type: 'pass', from: 'h2', to: 'h8' },
            { type: 'run', from: 'a8', to: 'a8' }
          ],
          zones: [
            { shape: 'rect', x: 37, y: 1, w: 21, h: 15, label: 'Ελεύθερος χώρος', color: '#ffcf3f' }
          ]
        },
        {
          caption: 'Αλλαγή πλευράς με ψηλή μπάλα. Ο αριστερός μπακ έχει ανέβει στον ελεύθερο χώρο και την παίρνει χωρίς πίεση.',
          duration: 2.2, hold: 3, ball: 'h3', ballLoft: true, ballTiming: [0.15, 0.95],
          positions: { h3: [52, 6], a7: [50, 15] },
          arrows: [
            { type: 'pass', from: 'h8', to: 'h3' },
            { type: 'run', from: 'h3', to: 'h3' },
            { type: 'run', from: 'a7', to: 'a7' }
          ],
          zones: [
            { shape: 'rect', x: 37, y: 1, w: 21, h: 15, label: 'Ελεύθερος χώρος', color: '#ffcf3f' }
          ]
        },
        {
          caption: 'Ο μπακ οδηγεί την μπάλα. Ο εξτρέμ κόβει προς τα μέσα και παίρνει μαζί του τον αμυντικό: ο διάδρομος ανοίγει.',
          camera: { x: 40, y: -3, w: 69, h: 48 },
          duration: 2, hold: 3, ball: 'h3',
          positions: { h3: [78, 7], h11: [80, 22], a2: [79, 19], h9: [84, 35], a4: [83, 32], a5: [83, 41], a7: [62, 13] },
          arrows: [
            { type: 'dribble', from: 'h3', to: 'h3' },
            { type: 'run', from: 'h11', to: 'h11', curve: 3 },
            { type: 'run', from: 'h9', to: 'h9' }
          ],
          zones: []
        },
        {
          caption: 'Σέντρα. Ο επιθετικός κάνει κίνηση μπροστά από τον στόπερ και κερδίζει τη θέση.',
          duration: 1.8, hold: 2.5, ball: 'h9', ballLoft: true, ballTiming: [0.1, 0.85],
          positions: { h9: [94, 32], a4: [91, 34], a5: [90, 40] },
          arrows: [
            { type: 'pass', from: 'h3', to: 'h9' },
            { type: 'run', from: 'h9', to: 'h9', curve: -2 }
          ],
          zones: []
        },
        {
          caption: 'Τελείωμα. Όλη η φάση ξεκίνησε επειδή η Ομάδα Β μαζεύτηκε στη μία πλευρά του γηπέδου.',
          duration: 1.2, hold: 3, ball: [105, 31.2], ballTiming: [0.05, 0.45],
          positions: { a1: [101, 35.5] },
          arrows: [
            { type: 'pass', from: 'h9', to: [105, 31.2], color: '#ff5a5a' }
          ],
          zones: []
        }
      ]
    }
  });
})();
