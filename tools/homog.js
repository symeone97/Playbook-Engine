/* Μετατροπή pixel του βίντεο -> μέτρα στο γήπεδο (homography).
   Χρήση:  node tools/homog.js spec.json
   spec = {
     "cal": [[px, py, X, Y], ...],   // σημεία αναφοράς πάνω σε γραμμές του γηπέδου (τουλάχιστον 4).
                                      // Βάλε null στο X ή στο Y όταν ξέρεις μόνο τη γραμμή
                                      // (π.χ. [x, y, null, 68] = κάπου πάνω στην κοντινή πλάγια γραμμή).
     "pts": { "Silva": [px, py], ... }   // πόδια παικτών / μπάλα
   }
   Συντεταγμένες γηπέδου: x 0..105 (η ομάδα μας επιτίθεται δεξιά), y 0..68 (68 = κοντινή πλάγια). */
const fs = require('fs');
const { fit } = require('./homog-core.js');

const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const { map, residuals } = fit(spec.cal);
const r1 = x => Math.round(x * 2) / 2;
console.log('Έλεγχος σημείων αναφοράς (στόχος -> αποτέλεσμα):');
console.log(residuals.map(r => `  (${r.X},${r.Y}) -> (${r.x.toFixed(1)},${r.y.toFixed(1)})`).join('\n'));
console.log('Θέσεις:');
for (const [k, [px, py]] of Object.entries(spec.pts || {})) {
  const [x, y] = map(px, py);
  console.log('  ' + k.padEnd(12), r1(x), r1(y));
}
