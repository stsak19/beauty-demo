// Όσα αλλάζουν πριν από τη δημοσίευση. Ό,τι μένει κενό δεν εμφανίζεται ή δείχνει προσωρινό κείμενο.
window.SITE = {
  draft: true, // false: φεύγει η μπάρα «Προσχέδιο». Αφαιρέστε τότε και το robots noindex από το index.html.
  name: '',
  email: '',
  phone: '',
  // Σε ευρώ, χωρίς ΦΠΑ: τον μήνα και τον χρόνο. Με null δεν φαίνεται τιμή.
  prices: {
    form: { month: 9, year: 90 },
    page: { month: 19, year: 190 },
    full: { month: 35, year: 350 },
  },
  // Το στήσιμο, σε ευρώ, πληρώνεται μία φορά. Τα σύνολα των πακέτων βγαίνουν από εδώ.
  setup: [
    { what: 'Λογότυπο, χρώματα και ερωτήσεις φόρμας', price: 30, packs: ['form', 'page', 'full'] },
    { what: 'Σελίδα με υπηρεσίες, τιμές και φωτογραφίες', price: 60, packs: ['page', 'full'] },
    { what: 'Προφίλ και ημερολόγιο ομάδας', price: 40, packs: ['full'] },
    { what: 'Εκτύπωση του QR', price: 15, packs: ['form', 'page', 'full'], optional: true },
    { what: 'Πέρασμα των πελατών σας', price: 15, packs: ['form', 'page', 'full'], optional: true },
  ],
}
