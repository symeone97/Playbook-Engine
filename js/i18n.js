/* Languages of the app (window.I18N). Every text the coach sees lives here, in Greek and English.
   t('key', {n: 3}) returns the text in the chosen language and fills {n}; a missing key falls back to Greek.
   The choice is stored under playbook-engine-v1:lang; with none, the browser's language decides
   (the first of the browser's languages that the app has; none of them → English). tools/measure.html reads the same setting.
   To add a language: add a block below with the same keys, and its name to NAMES. */
(function () {
  const KEY = 'playbook-engine-v1:lang';
  const NAMES = { el: 'Ελληνικά', en: 'English' };
  const STR = {
    el: {
      'meta.desc': 'Playbook: φτιάξε τακτικές φάσεις βήμα-βήμα και βγάλ\' τες σε βίντεο ή εικόνες.',
      'lang.label': '🌐 Γλώσσα · Language',
      'lang.hint': 'Η γλώσσα της εφαρμογής και των ενδείξεων στο βίντεο (ΒΗΜΑ, Πάσα…). Οι δικές σου λεζάντες μένουν όπως τις έγραψες.',

      // bar
      'bar.scene': 'Φάση', 'bar.new': '＋ Νέα', 'bar.newTitle': 'Νέα φάση', 'bar.panel': 'Πάνελ (εξαγωγή, επεξεργασία)',
      'mode.play': '▶ Αναπαραγωγή', 'mode.edit': '✎ Επεξεργασία',
      'bar.restart': 'Από την αρχή', 'bar.prev': 'Προηγούμενο βήμα (←)', 'bar.play': 'Play / Pause (Space)', 'bar.next': 'Επόμενο βήμα (→)',
      'bar.speed': 'Ταχύτητα', 'bar.loop': 'Loop', 'bar.intro': 'Εισαγωγή', 'bar.step': 'Βήμα {i}/{n}',
      'rotate': '↻ Γύρισε το κινητό οριζόντια για μεγαλύτερο γήπεδο',
      'sel.none': '— Καμία φάση ακόμα —', 'sel.mine': 'Οι φάσεις μου', 'sel.examples': 'Παραδείγματα',

      // «New phase» dialog
      'dlg.title': 'Νέα φάση', 'dlg.sub': 'Οι παίκτες μπαίνουν στον σχηματισμό που διαλέγεις. Μετά τους σέρνεις όπου θες και προσθέτεις βήματα.',
      'dlg.lblTitle': 'Τίτλος', 'dlg.phTitle': 'π.χ. Ανάπτυξη από τον τερματοφύλακα',
      'dlg.home': 'Η ομάδα μας (επιτίθεται προς τα δεξιά)', 'dlg.away': 'Αντίπαλος',
      'dlg.name': 'Όνομα', 'dlg.phHome': 'π.χ. Ακαδημία U14', 'dlg.phAway': 'π.χ. Αντίπαλος', 'dlg.formation': 'Σχηματισμός',
      'dlg.brand': 'Υπογραφή', 'dlg.phBrand': 'π.χ. όνομα ομάδας ή ακαδημίας', 'dlg.cancel': 'Άκυρο', 'dlg.create': 'Δημιουργία',
      'form.11v11': '11 εναντίον 11', 'form.youth': 'Ακαδημίες',
      'form.noneHome': 'Χωρίς παίκτες (τους βάζω ένα-ένα)', 'form.noneAway': 'Χωρίς αντίπαλο',

      // defaults written into a new phase
      'def.home': 'Ομάδα μας', 'def.away': 'Αντίπαλος', 'def.title': 'Νέα φάση', 'def.phase': 'Φάση', 'def.copy': ' (αντίγραφο)', 'def.zoom': 'Ζουμ',
      'wc.title': 'Φτιάξε την πρώτη σου φάση',
      'wc.text': 'Πάτα «＋ Νέα» για ομάδες και σχηματισμούς, ή άνοιξε μια φάση από αρχείο .json (☰ → Αρχείο).',

      // video overlay
      'vid.step': 'ΒΗΜΑ', 'vid.pass': 'Πάσα', 'vid.run': 'Κίνηση χωρίς μπάλα', 'vid.dribble': 'Ντρίμπλα',

      // cameras
      'cam.full': 'Ολόκληρο γήπεδο', 'cam.bottom': 'Κάτω πλευρά (όλο το μήκος)', 'cam.top': 'Πάνω πλευρά (όλο το μήκος)',
      'cam.leftBottom': 'Αριστερό μέρος – κάτω', 'cam.leftTop': 'Αριστερό μέρος – πάνω',
      'cam.rightBottom': 'Δεξί μέρος – κάτω', 'cam.rightTop': 'Δεξί μέρος – πάνω',
      'cam.same': '— όπως το προηγούμενο —', 'cam.custom': 'Προσαρμοσμένη',

      // toasts and dialogs
      't.storageFull': 'Γέμισε η μνήμη του browser: κράτα .json και σβήσε παλιές φάσεις',
      't.noUndo': 'Τίποτα για αναίρεση', 't.ballGiven': 'Η μπάλα δόθηκε στον παίκτη',
      't.biggerRect': 'Σύρε ένα μεγαλύτερο ορθογώνιο', 't.zoomSet': 'Ζουμ σε αυτό το βήμα · επαναφορά: Κάμερα → Ολόκληρο γήπεδο',
      't.zoomHow': 'Ζουμ: σύρε ένα ορθογώνιο γύρω από ό,τι θες να φαίνεται',
      'c.delPlayer': 'Διαγραφή παίκτη από όλη τη φάση;',
      't.oneStep': 'Χρειάζεται τουλάχιστον ένα βήμα', 'c.delStep': 'Διαγραφή βήματος {n};',
      'a.noRoom': 'Δεν χωράει άλλη φάση στη μνήμη του browser. Κράτα .json από παλιές φάσεις και σβήσ\' τες.',
      't.noMine': 'Δεν έχεις ακόμα δικές σου φάσεις', 't.backupAll': 'Αντίγραφο {n} φάσεων: φύλαξε το αρχείο κάπου ασφαλές',
      't.copied': 'Έγινε αντίγραφο στις «Οι φάσεις μου»',
      'c.delScene': 'Διαγραφή της φάσης «{name}»;\nΔεν αναιρείται. Αν τη χρειάζεσαι, κράτα πρώτα αντίγραφο .json.',
      't.deleted': 'Η φάση διαγράφηκε', 't.newStart': 'Στήσε τους παίκτες και πάτα «＋ Βήμα»',
      't.pngs': 'Κατέβηκαν {n} εικόνες', 'a.noVideo': 'Ο browser δεν υποστηρίζει εγγραφή βίντεο. Δοκίμασε Chrome ή Edge.',
      't.videoDone': 'Το βίντεο κατέβηκε',
      't.allHere': 'Όλες οι φάσεις του αρχείου υπάρχουν ήδη εδώ',
      't.restored': 'Επανήλθαν {n} φάσεις στις «Οι φάσεις μου»', 't.restoredSkip': ' ({n} υπήρχαν ήδη)',
      'e.notPhase': 'δεν είναι αρχείο φάσης του Playbook', 'a.badFile': 'Μη έγκυρο αρχείο: {msg}',
      't.added': 'Προστέθηκε στις «Οι φάσεις μου»: {title}',
      'c.reset': 'Να χαθούν οι αλλαγές σου σε αυτή τη φάση και να επανέλθει η αρχική; (Κράτα πρώτα .json αν τις χρειάζεσαι)',
      't.welcome': 'Καλώς ήρθες! Πάτα ▶ για να δεις ένα παράδειγμα, ή «＋ Νέα» για τη δική σου φάση.',
      't.stepDraw': 'Βήμα {n}: ζωγράφισε τι αλλάζει',

      // backup notes
      'b.ok': '✓ Υπάρχει αντίγραφο σε αρχείο ({date}).',
      'b.changed': '<b>⚠ Έχεις αλλαγές μετά το τελευταίο αντίγραφο</b> ({date}).',
      'b.none': '<b>⚠ Αυτή η φάση δεν έχει αντίγραφο.</b> Υπάρχει μόνο σε αυτόν τον browser: αν καθαριστεί το ιστορικό ή αλλάξεις συσκευή, χάνεται.',
      'b.keep': '💾 Κράτα αντίγραφο τώρα',

      // tools (quick bar + panel)
      'tool.move': 'Μετακίνηση', 'tool.pass': 'Πάσα', 'tool.run': 'Κίνηση', 'tool.dribble': 'Ντρίμπλα', 'tool.zone': 'Ζώνη', 'tool.erase': 'Σβήσιμο',
      'tip.move': 'Σύρε παίκτες ή μπάλα · διπλό άγγιγμα σε παίκτη = του δίνεις τη μπάλα',
      'tip.pass': 'Πάσα: σύρε από παίκτη σε παίκτη (ή σε κενό χώρο)',
      'tip.run': 'Κίνηση χωρίς μπάλα: σύρε από τον παίκτη προς τα πού πάει',
      'tip.dribble': 'Ντρίμπλα: σύρε από τον παίκτη με τη μπάλα προς τα πού πάει',
      'tip.zone': 'Ζώνη: σύρε ένα ορθογώνιο πάνω στο γήπεδο',
      'tip.erase': 'Σβήσιμο: άγγιξε ένα βέλος ή μια ζώνη',
      'q.undo': 'Αναίρεση', 'q.step': '＋ Βήμα', 'q.stepTitle': 'Νέο βήμα μετά από αυτό',

      // play panel
      'p.welcomeH': 'Καλώς ήρθες',
      'p.welcomeEmpty': 'Εδώ φτιάχνεις τακτικές φάσεις βήμα-βήμα και τις βγάζεις σε βίντεο ή εικόνες.<br><br><b>1.</b> «＋ Νέα φάση»: τίτλος, ομάδες, χρώματα, σχηματισμοί.<br><b>2.</b> Στήνεις τους παίκτες και ζωγραφίζεις πάσες, κινήσεις, ντρίμπλες, ένα βήμα τη φορά.<br><b>3.</b> «▶ Αναπαραγωγή» και «🎬 Εγγραφή βίντεο».',
      'p.welcomeEmptyNote': 'Οι φάσεις σου αποθηκεύονται αυτόματα σε αυτή τη συσκευή. Για να στείλεις μια φάση σε άλλον, κατέβασέ τη σε .json.',
      'p.phase': 'Φάση', 'p.stats': '{n} βήματα · {s}s',
      'p.newScene': '＋ Νέα φάση', 'p.dup': '⧉ Αντίγραφο', 'p.dupTitle': 'Αντίγραφο στις «Οι φάσεις μου»', 'p.del': '🗑 Διαγραφή',
      'p.welcomeExample': '<b>Καλώς ήρθες!</b> Αυτή είναι μια έτοιμη φάση-παράδειγμα: πάτα <b>▶</b> για να τη δεις.<br><br>Για τη δική σου φάση πάτα <b>«＋ Νέα φάση»</b>: τίτλος, ομάδες, σχηματισμοί, και μετά ζωγραφίζεις πάσες και κινήσεις βήμα-βήμα.<br><br>Για να αλλάξεις το παράδειγμα, πάτα «⧉ Αντίγραφο».',
      'p.example': 'Αυτό είναι παράδειγμα. Για να το κάνεις δικό σου, πάτα «⧉ Αντίγραφο».',
      'p.holdsH': 'Παύσεις ανάμεσα στις κινήσεις',
      'p.hold1': 'Κανονικές (100%)', 'p.hold06': 'Μικρότερες (60%)', 'p.hold04': 'Σύντομες (40%)', 'p.hold025': 'Ελάχιστες (25%)',
      'p.holdsHint': 'Πόση ώρα μένουν ακίνητοι οι παίκτες μετά από κάθε κίνηση. Ισχύει και για το βίντεο. Οι λεζάντες θέλουν χρόνο για διάβασμα: στο «Ελάχιστες» κράτα τες σύντομες.',
      'p.exportH': 'Εξαγωγή', 'p.video': '🎬 Εγγραφή βίντεο (1920×1080)',
      'p.recording': '● Εγγραφή σε εξέλιξη — μην αλλάξεις καρτέλα και μην κλειδώσεις την οθόνη',
      'p.png': '🖼 PNG τρέχοντος καρέ', 'p.pngAll': '🗂 PNG όλων των βημάτων',
      'p.fileH': 'Αρχείο', 'p.saveJson': '💾 Αποθήκευση φάσης (.json)', 'p.saveAll': '🗄 Αντίγραφο όλων των φάσεων μου ({n})',
      'p.loadJson': '📂 Άνοιγμα φάσης ή αντιγράφου από αρχείο (.json)', 'p.reset': '↺ Επαναφορά παραδείγματος στην αρχική',
      'p.fileHint': 'Οι φάσεις σου αποθηκεύονται αυτόματα μόνο σε αυτή τη συσκευή. Με το .json κρατάς αντίγραφο ή τη στέλνεις σε άλλον προπονητή: εκείνος την ανοίγει με «Άνοιγμα από αρχείο».<br><br>Το «Αντίγραφο όλων» βγάζει όλες τις φάσεις σου σε ένα αρχείο. Σε νέο κινητό ή υπολογιστή, το ανοίγεις με «Άνοιγμα από αρχείο» και επανέρχονται όλες.',
      'p.ios': '<b>iPhone / iPad:</b> πρόσθεσε την εφαρμογή στην αρχική οθόνη (Κοινοποίηση → «Προσθήκη στην οθόνη Αφετηρίας»). Αλλιώς το Safari μπορεί να σβήσει τις φάσεις σου αν δεν ανοίξεις την εφαρμογή για μερικές μέρες.',
      'p.toolsH': 'Εργαλεία', 'p.measure': '📐 Μέτρηση θέσεων από βίντεο', 'p.install': '⤓ Εγκατάσταση εφαρμογής',
      'p.keysH': 'Συντομεύσεις', 'p.keys': 'Space: play/pause · ← →: βήματα<br>Σε κινητό/tablet: διπλό άγγιγμα σε παίκτη = του δίνεις τη μπάλα.',
      'sheet.edit': 'Επεξεργασία', 'sheet.play': 'Εξαγωγή & αρχεία',

      // edit panel
      'e.playerH': 'Παίκτης', 'e.label': 'Σήμα', 'e.phLabel': 'π.χ. RB, 8', 'e.name': 'Όνομα', 'e.phName': 'π.χ. Silva',
      'e.team': 'Ομάδα', 'e.highlight': 'Τονισμός', 'e.gold': 'χρυσό δαχτυλίδι', 'e.giveBall': '⚽ Δώσε μπάλα', 'e.delete': 'Διαγραφή',
      'e.curve': 'Καμπύλη', 'e.noArrows': 'Κανένα βέλος. Διάλεξε Πάσα / Κίνηση / Ντρίμπλα και σύρε πάνω στο γήπεδο.',
      'e.zoneLabel': 'Ετικέτα ζώνης',
      'e.howH': 'Πώς φτιάχνεις τη φάση',
      'e.how': '1. Σύρε τους παίκτες στη θέση που ξεκινά η φάση. Διπλό κλικ (ή διπλό άγγιγμα) σε παίκτη = του δίνεις τη μπάλα.<br>2. Γράψε από κάτω τι συμβαίνει (λεζάντα).<br>3. Πάτα «+ Νέο βήμα μετά» και ζωγράφισε πάσες, κινήσεις, ντρίμπλες. Κάθε βήμα = μία κίνηση.<br>4. «▶ Αναπαραγωγή» για να το δεις, και ☰ → «Εγγραφή βίντεο».',
      'e.stepsH': 'Βήματα', 'e.addStep': '+ Νέο βήμα μετά', 'e.delStep': 'Διαγραφή βήματος',
      'e.stepH': 'Βήμα {n}', 'e.phCaption': 'Τι συμβαίνει σε αυτό το βήμα (εμφανίζεται κάτω στο βίντεο)',
      'e.camera': 'Κάμερα', 'e.zoom': '⛶ Ζουμ', 'e.zoomTitle': 'Σύρε ορθογώνιο πάνω στο γήπεδο (C)',
      'e.zoomHint': 'Σύρε ένα ορθογώνιο γύρω από το κομμάτι του γηπέδου που θες να φαίνεται σε αυτό το βήμα.',
      'e.move': 'Κίνηση (s)', 'e.hold': 'Παύση (s)', 'e.loft': 'Ψηλή μπάλα', 'e.loftHint': 'σέντρα / μπαλιά στον αέρα',
      'e.toolsH': 'Εργαλεία',
      'e.toolsHint': '<b>Μετακίνηση:</b> σύρε παίκτες/μπάλα. Διπλό κλικ σε παίκτη = του δίνεις τη μπάλα.<br><b>Κίνηση/Ντρίμπλα:</b> σύρε από παίκτη προς τα πού πάει — μετακινείται αυτόματα.<br><b>Πάσα:</b> σύρε από παίκτη σε παίκτη (ή σε κενό χώρο).<br>Τα διάφανα κυκλάκια δείχνουν πού ήταν οι παίκτες στο προηγούμενο βήμα.',
      'e.arrowsH': 'Βέλη βήματος', 'e.zonesH': 'Ζώνες βήματος', 'e.playersH': 'Παίκτες',
      'e.cardH': 'Εισαγωγική κάρτα', 'e.cardShow': 'Εμφάνιση', 'e.cardShowHint': 'στην αρχή του βίντεο',
      'e.kicker': 'Επικεφαλίδα', 'e.phKicker': 'π.χ. ΟΜΑΔΑ Α – ΟΜΑΔΑ Β · 22:41',
      'e.cardTitle': 'Τίτλος', 'e.phCardTitle': 'Αλλαγή γραμμής = νέα γραμμή στην κάρτα', 'e.cardText': 'Κείμενο', 'e.cardDur': 'Διάρκεια (s)',
      'e.generalH': 'Γενικά', 'e.title': 'Τίτλος', 'e.subtitle': 'Υπότιτλος', 'e.brand': 'Υπογραφή', 'e.team1': 'Ομάδα 1', 'e.team2': 'Ομάδα 2'
    },

    en: {
      'meta.desc': 'Playbook: build tactical phases step by step and export them as video or images.',
      'lang.label': '🌐 Language · Γλώσσα',
      'lang.hint': 'The language of the app and of the labels in the video (STEP, Pass…). Your own captions stay as you wrote them.',

      'bar.scene': 'Phase', 'bar.new': '＋ New', 'bar.newTitle': 'New phase', 'bar.panel': 'Panel (export, editing)',
      'mode.play': '▶ Play', 'mode.edit': '✎ Edit',
      'bar.restart': 'From the start', 'bar.prev': 'Previous step (←)', 'bar.play': 'Play / Pause (Space)', 'bar.next': 'Next step (→)',
      'bar.speed': 'Speed', 'bar.loop': 'Loop', 'bar.intro': 'Intro', 'bar.step': 'Step {i}/{n}',
      'rotate': '↻ Turn your phone sideways for a bigger pitch',
      'sel.none': '— No phase yet —', 'sel.mine': 'My phases', 'sel.examples': 'Examples',

      'dlg.title': 'New phase', 'dlg.sub': 'Players are placed in the formation you pick. Then you drag them where you want and add steps.',
      'dlg.lblTitle': 'Title', 'dlg.phTitle': 'e.g. Building up from the goalkeeper',
      'dlg.home': 'Our team (attacks to the right)', 'dlg.away': 'Opponent',
      'dlg.name': 'Name', 'dlg.phHome': 'e.g. U14 Academy', 'dlg.phAway': 'e.g. Opponent', 'dlg.formation': 'Formation',
      'dlg.brand': 'Signature', 'dlg.phBrand': 'e.g. club or academy name', 'dlg.cancel': 'Cancel', 'dlg.create': 'Create',
      'form.11v11': '11 v 11', 'form.youth': 'Youth football',
      'form.noneHome': 'No players (I add them one by one)', 'form.noneAway': 'No opponent',

      'def.home': 'Our team', 'def.away': 'Opponent', 'def.title': 'New phase', 'def.phase': 'Phase', 'def.copy': ' (copy)', 'def.zoom': 'Zoom',
      'wc.title': 'Build your first phase',
      'wc.text': 'Press «＋ New» for teams and formations, or open a phase from a .json file (☰ → File).',

      'vid.step': 'STEP', 'vid.pass': 'Pass', 'vid.run': 'Off-ball run', 'vid.dribble': 'Carry',

      'cam.full': 'Whole pitch', 'cam.bottom': 'Bottom side (full length)', 'cam.top': 'Top side (full length)',
      'cam.leftBottom': 'Left part – bottom', 'cam.leftTop': 'Left part – top',
      'cam.rightBottom': 'Right part – bottom', 'cam.rightTop': 'Right part – top',
      'cam.same': '— same as before —', 'cam.custom': 'Custom',

      't.storageFull': 'Browser storage is full: keep a .json and delete old phases',
      't.noUndo': 'Nothing to undo', 't.ballGiven': 'Ball given to the player',
      't.biggerRect': 'Drag a bigger rectangle', 't.zoomSet': 'Zoom on this step · to undo: Camera → Whole pitch',
      't.zoomHow': 'Zoom: drag a rectangle around what you want to show',
      'c.delPlayer': 'Delete this player from the whole phase?',
      't.oneStep': 'A phase needs at least one step', 'c.delStep': 'Delete step {n}?',
      'a.noRoom': 'There is no room for another phase in browser storage. Keep a .json of old phases and delete them.',
      't.noMine': 'You have no phases of your own yet', 't.backupAll': 'Backup of {n} phases: keep the file somewhere safe',
      't.copied': 'Copied to «My phases»',
      'c.delScene': 'Delete the phase «{name}»?\nThis cannot be undone. If you need it, keep a .json copy first.',
      't.deleted': 'Phase deleted', 't.newStart': 'Set up the players and press «＋ Step»',
      't.pngs': '{n} images downloaded', 'a.noVideo': 'This browser cannot record video. Try Chrome or Edge.',
      't.videoDone': 'Video downloaded',
      't.allHere': 'All phases in this file are already here',
      't.restored': '{n} phases restored to «My phases»', 't.restoredSkip': ' ({n} were already here)',
      'e.notPhase': 'it is not a Playbook phase file', 'a.badFile': 'Invalid file: {msg}',
      't.added': 'Added to «My phases»: {title}',
      'c.reset': 'Discard your changes to this phase and restore the original? (Keep a .json first if you need them)',
      't.welcome': 'Welcome! Press ▶ to watch an example, or «＋ New» for your own phase.',
      't.stepDraw': 'Step {n}: draw what changes',

      'b.ok': '✓ There is a backup file ({date}).',
      'b.changed': '<b>⚠ You have changes since the last backup</b> ({date}).',
      'b.none': '<b>⚠ This phase has no backup.</b> It only exists in this browser: if the browser data is cleared or you change device, it is lost.',
      'b.keep': '💾 Back up now',

      'tool.move': 'Move', 'tool.pass': 'Pass', 'tool.run': 'Run', 'tool.dribble': 'Dribble', 'tool.zone': 'Zone', 'tool.erase': 'Erase',
      'tip.move': 'Drag players or the ball · double-tap a player to give them the ball',
      'tip.pass': 'Pass: drag from player to player (or into space)',
      'tip.run': 'Off-ball run: drag from the player to where they go',
      'tip.dribble': 'Dribble: drag from the player on the ball to where they go',
      'tip.zone': 'Zone: drag a rectangle on the pitch',
      'tip.erase': 'Erase: tap an arrow or a zone',
      'q.undo': 'Undo', 'q.step': '＋ Step', 'q.stepTitle': 'New step after this one',

      'p.welcomeH': 'Welcome',
      'p.welcomeEmpty': 'Here you build tactical phases step by step and export them as video or images.<br><br><b>1.</b> «＋ New phase»: title, teams, colours, formations.<br><b>2.</b> Set up the players and draw passes, runs and dribbles, one step at a time.<br><b>3.</b> «▶ Play» and «🎬 Record video».',
      'p.welcomeEmptyNote': 'Your phases are saved automatically on this device. To send a phase to someone, download it as .json.',
      'p.phase': 'Phase', 'p.stats': '{n} steps · {s}s',
      'p.newScene': '＋ New phase', 'p.dup': '⧉ Duplicate', 'p.dupTitle': 'Copy to «My phases»', 'p.del': '🗑 Delete',
      'p.welcomeExample': '<b>Welcome!</b> This is a ready-made example phase: press <b>▶</b> to watch it.<br><br>For your own phase press <b>«＋ New phase»</b>: title, teams, formations, then you draw passes and runs step by step.<br><br>To change the example, press «⧉ Duplicate».',
      'p.example': 'This is an example. To make it your own, press «⧉ Duplicate».',
      'p.holdsH': 'Pauses between moves',
      'p.hold1': 'Normal (100%)', 'p.hold06': 'Shorter (60%)', 'p.hold04': 'Short (40%)', 'p.hold025': 'Minimal (25%)',
      'p.holdsHint': 'How long players stand still after each move. It applies to the video too. Captions need time to be read: with «Minimal», keep them short.',
      'p.exportH': 'Export', 'p.video': '🎬 Record video (1920×1080)',
      'p.recording': '● Recording — do not switch tabs or lock the screen',
      'p.png': '🖼 PNG of this frame', 'p.pngAll': '🗂 PNG of every step',
      'p.fileH': 'File', 'p.saveJson': '💾 Save phase (.json)', 'p.saveAll': '🗄 Back up all my phases ({n})',
      'p.loadJson': '📂 Open a phase or backup file (.json)', 'p.reset': '↺ Restore the original example',
      'p.fileHint': 'Your phases are saved automatically, only on this device. With the .json you keep a copy or send it to another coach, who opens it with «Open a file».<br><br>«Back up all» puts all your phases in one file. On a new phone or computer, open it with «Open a file» and they all come back.',
      'p.ios': '<b>iPhone / iPad:</b> add the app to your Home Screen (Share → «Add to Home Screen»). Otherwise Safari may delete your phases if you do not open the app for a few days.',
      'p.toolsH': 'Tools', 'p.measure': '📐 Measure positions from video', 'p.install': '⤓ Install the app',
      'p.keysH': 'Shortcuts', 'p.keys': 'Space: play/pause · ← →: steps<br>On phone/tablet: double-tap a player to give them the ball.',
      'sheet.edit': 'Edit', 'sheet.play': 'Export & files',

      'e.playerH': 'Player', 'e.label': 'Badge', 'e.phLabel': 'e.g. RB, 8', 'e.name': 'Name', 'e.phName': 'e.g. Silva',
      'e.team': 'Team', 'e.highlight': 'Highlight', 'e.gold': 'gold ring', 'e.giveBall': '⚽ Give the ball', 'e.delete': 'Delete',
      'e.curve': 'Curve', 'e.noArrows': 'No arrows yet. Pick Pass / Run / Dribble and drag on the pitch.',
      'e.zoneLabel': 'Zone label',
      'e.howH': 'How to build the phase',
      'e.how': '1. Drag the players to where the phase starts. Double-click (or double-tap) a player to give them the ball.<br>2. Write below what happens (caption).<br>3. Press «+ New step after» and draw passes, runs, dribbles. Each step = one move.<br>4. «▶ Play» to watch it, and ☰ → «Record video».',
      'e.stepsH': 'Steps', 'e.addStep': '+ New step after', 'e.delStep': 'Delete step',
      'e.stepH': 'Step {n}', 'e.phCaption': 'What happens in this step (shown at the bottom of the video)',
      'e.camera': 'Camera', 'e.zoom': '⛶ Zoom', 'e.zoomTitle': 'Drag a rectangle on the pitch (C)',
      'e.zoomHint': 'Drag a rectangle around the part of the pitch you want to show in this step.',
      'e.move': 'Move (s)', 'e.hold': 'Pause (s)', 'e.loft': 'Lofted ball', 'e.loftHint': 'cross / ball in the air',
      'e.toolsH': 'Tools',
      'e.toolsHint': '<b>Move:</b> drag players/ball. Double-click a player to give them the ball.<br><b>Run/Dribble:</b> drag from a player to where they go — they move there automatically.<br><b>Pass:</b> drag from player to player (or into space).<br>The faint circles show where players stood in the previous step.',
      'e.arrowsH': 'Arrows in this step', 'e.zonesH': 'Zones in this step', 'e.playersH': 'Players',
      'e.cardH': 'Intro card', 'e.cardShow': 'Show', 'e.cardShowHint': 'at the start of the video',
      'e.kicker': 'Heading', 'e.phKicker': 'e.g. TEAM A – TEAM B · 22:41',
      'e.cardTitle': 'Title', 'e.phCardTitle': 'A line break = a new line on the card', 'e.cardText': 'Text', 'e.cardDur': 'Duration (s)',
      'e.generalH': 'General', 'e.title': 'Title', 'e.subtitle': 'Subtitle', 'e.brand': 'Signature', 'e.team1': 'Team 1', 'e.team2': 'Team 2'
    }
  };

  function detect() {
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (STR[saved]) return saved;
    // the browser's languages in order of preference: the first one we have wins (en-GB, el → English)
    const prefs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (const l of prefs) { const base = String(l).toLowerCase().split('-')[0]; if (STR[base]) return base; }
    return 'en';
  }
  const lang = detect();
  document.documentElement.lang = lang;

  function t(key, vars) {
    let s = (STR[lang] && STR[lang][key]) ?? STR.el[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    return s;
  }
  // the page reloads in the new language: simpler and safer than re-labelling everything in place
  function set(l) {
    if (!STR[l] || l === lang) return;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    location.reload();
  }
  // static texts in index.html: data-i18n (text), data-i18n-title, data-i18n-ph (placeholder), data-i18n-content
  function apply(root) {
    (root || document).querySelectorAll('[data-i18n],[data-i18n-title],[data-i18n-ph],[data-i18n-content]').forEach(el => {
      if (el.dataset.i18n) el.textContent = t(el.dataset.i18n);
      if (el.dataset.i18nTitle) { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', el.title); }
      if (el.dataset.i18nPh) el.placeholder = t(el.dataset.i18nPh);
      if (el.dataset.i18nContent) el.content = t(el.dataset.i18nContent);
    });
  }
  window.I18N = { lang, t, set, apply, NAMES, locale: lang === 'el' ? 'el-GR' : 'en-GB' };
})();
