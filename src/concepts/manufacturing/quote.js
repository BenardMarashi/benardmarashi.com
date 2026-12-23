// The quote form works locally: it reads a file name, checks the batch size against what the shop takes, and says plainly that nothing was sent.
export default function quote() {
  const form = document.getElementById('quote'), file = document.getElementById('file'), drop = document.getElementById('drop'), name = drop.querySelector('strong'), note = drop.querySelector('span'), qty = document.getElementById('qty'), hint = document.getElementById('qn'), said = document.getElementById('said');
  const take = (f) => { if (!f) return; name.textContent = f.name; note.textContent = `${Math.max(1, Math.round(f.size / 1024)).toLocaleString('en-US')} KB, ready to go with your request.`; drop.classList.add('has'); };
  file.addEventListener('change', () => take(file.files[0]));
  for (const t of ['dragenter', 'dragover']) drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); });
  for (const t of ['dragleave', 'drop']) drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); });
  drop.addEventListener('drop', (e) => take(e.dataTransfer.files[0]));
  qty.addEventListener('input', () => { const n = parseInt(qty.value.replace(/\D/g, ''), 10); hint.textContent = !n ? '' : n < 25 ? 'Under 25 is fine as a prototype, if a production run follows.' : n > 50000 ? 'Over 50,000 is more than we take on. We can say who to call.' : n > 5000 ? 'We can ship this in monthly batches.' : 'A good size for us.'; });
  form.addEventListener('submit', (e) => { e.preventDefault(); said.textContent = 'This is a concept design, so nothing was sent.'; });
}
