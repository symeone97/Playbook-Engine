/* ΠΡΟΤΥΠΟ ΝΕΑΣ ΦΑΣΗΣ — αντέγραψέ το (π.χ. scenes/omada-a-omada-b-1512.js), άλλαξέ το και
   πρόσθεσε στο index.html μια γραμμή <script src="scenes/....js"></script> στο σημείο που δείχνει το σχόλιο.

   Συντεταγμένες σε μέτρα: x 0..105 (η ομάδα "home" επιτίθεται προς τα δεξιά), y 0..68
   (y = 0 η μακρινή πλάγια, y = 68 η κοντινή· η δεξιά πλευρά της home ομάδας είναι κάτω).
   Τις θέσεις τις παίρνεις από το βίντεο με το tools/measure.html (δες README).

   Κάθε βήμα γράφει ΜΟΝΟ ό,τι αλλάζει· οι υπόλοιποι παίκτες μένουν εκεί που ήταν.
   Αν αλλάξεις κάτι εδώ ενώ η φάση έχει ήδη ανοίξει στον browser, ανέβασε το version κατά 1. */
(function () {
  (window.SCENES = window.SCENES || []).push({
    key: 'nea-fasi',                       // μοναδικό όνομα, χωρίς κενά
    name: 'Νέα φάση',                  // όπως φαίνεται στο μενού
    version: 1,
    data: {
      title: 'Playbook title',
      subtitle: 'Team A – Team B · 15:12 · What the move shows',
      brand: 'Your name',
      holdScale: 0.4,                        // παύσεις: 1 = όπως γράφει κάθε βήμα (hold), 0.4 = 40% τους
      teams: {
        home: { name: 'Team A', color: '#13a052', stroke: '#ffffff', text: '#ffffff' },
        away: { name: 'Team B', color: '#c8102e', stroke: '#ffffff', text: '#ffffff' }
      },
      card: { show: true, duration: 4, number: '1', kicker: 'TEAM A – TEAM B · 15:12', text: 'One sentence on what you are about to see.', title: 'Playbook\ntitle' },
      players: [
        // id: ό,τι θες (μοναδικό) · label: νούμερο φανέλας · name: όνομα κάτω από τον παίκτη (ή '')
        { id: 'h1', team: 'home', label: '1', name: '' },
        { id: 'h9', team: 'home', label: '9', name: 'Striker' },
        { id: 'h2', team: 'home', label: '2', name: 'Your player', highlight: true },
        { id: 'a1', team: 'away', label: '1', name: '' },
        { id: 'a4', team: 'away', label: '4', name: '' }
      ],
      steps: [
        {
          caption: '15:12 — The starting picture of the move.',
          camera: 'full', hold: 4, ball: 'h9',
          positions: { h1: [5, 34], h9: [60, 30], h2: [55, 60], a1: [100, 34], a4: [70, 35] },
          arrows: [], zones: []
        },
        {
          caption: '15:14 — Pass to our player, who carries the ball forward.',
          duration: 2, hold: 4,
          ball: 'h2', ballTiming: [0.05, 0.5],          // πότε φεύγει και πότε φτάνει η μπάλα (0..1 του βήματος)
          // camera: { x: 40, y: 30, w: 60, h: 34 },     // ζουμ: όσο μικρότερο το h τόσο πιο κοντά
          positions: { h2: [68, 55], a4: [72, 45] },
          arrows: [
            { type: 'pass', from: 'h9', to: 'h2' },                 // πάσα (λευκή)
            { type: 'dribble', from: 'h2', to: 'h2', curve: -1 },   // κίνηση με μπάλα (κίτρινη)· curve = καμπύλη
            { type: 'run', from: 'a4', to: 'a4' }                   // κίνηση χωρίς μπάλα (μπλε διακεκομμένη)
            // σουτ: { type: 'pass', from: [x, y], to: [105, 34], color: '#ff5a5a' }
          ],
          zones: [
            // { shape: 'ellipse', x: 70, y: 40, w: 10, h: 8, label: 'Free space', color: '#ffcf3f' }  // x, y = πάνω αριστερή γωνία
          ]
        }
      ]
    }
  });
})();
