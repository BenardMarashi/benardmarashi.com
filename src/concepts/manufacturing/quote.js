import { num, t as tt } from '../lang.js';
// The quote form works locally: it reads a file name, checks the batch size against what the shop takes, and says plainly that nothing was sent.
export default function quote() {
  const form = document.getElementById('quote'), file = document.getElementById('file'), drop = document.getElementById('drop'), name = drop.querySelector('strong'), note = drop.querySelector('span'), qty = document.getElementById('qty'), hint = document.getElementById('qn'), said = document.getElementById('said');
  const take = (f) => { if (!f) return; name.textContent = f.name; note.textContent = `${num(Math.max(1, Math.round(f.size / 1024)))} KB, ${tt('ready to go with your request.', 'gati për t’u nisur me kërkesën tuaj.')}`; drop.classList.add('has'); };
  file.addEventListener('change', () => take(file.files[0]));
  for (const t of ['dragenter', 'dragover']) drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); });
  for (const t of ['dragleave', 'drop']) drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); });
  drop.addEventListener('drop', (e) => take(e.dataTransfer.files[0]));
  qty.addEventListener('input', () => { const n = parseInt(qty.value.replace(/\D/g, ''), 10); hint.textContent = !n ? '' : n < 25 ? tt('Under 25 is fine as a prototype, if a production run follows.', 'Nën 25 e bëjmë si prototip, nëse pas tij vjen seria.') : n > 50000 ? tt('Over 50,000 is more than we take on. We can say who to call.', 'Mbi 50 000 është më shumë seç marrim. Ju tregojmë ku të telefononi.') : n > 5000 ? tt('We can ship this in monthly batches.', 'Mund ta dërgojmë me pjesë, çdo muaj.') : tt('A good size for us.', 'Sasi e mirë për ne.'); });
  form.addEventListener('submit', (e) => { e.preventDefault(); said.textContent = tt('This is a concept design, so nothing was sent.', 'Ky është një website koncept, ndaj nuk u dërgua asgjë.'); });
}
