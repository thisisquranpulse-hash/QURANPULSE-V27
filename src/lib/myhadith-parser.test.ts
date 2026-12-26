import test from 'node:test'
import assert from 'node:assert/strict'
import {
  decodeHtmlEntities,
  extractHadithSearchKeywords,
  parseHadithDetailHtml,
  parseIlmuDetailHtml,
  parseIlmuListHtml,
  parseManhalDetailHtml,
  parseManhalListHtml,
  parseSearchCardsHtml,
  parseSearchTotalCount,
  shouldQueryMyHadith,
} from './myhadith-parser'

test('decodeHtmlEntities decodes named and numeric entities cleanly', () => {
  assert.equal(
    decodeHtmlEntities('Sahih &amp; Hasan &#039;Umar &ldquo;Niat&rdquo; &#x627;'),
    "Sahih & Hasan 'Umar “Niat” ا"
  )
})

test('parseSearchCardsHtml and parseSearchTotalCount parse JAKIM myHadith cards', () => {
  const sampleHtml = `
    <div>584 Hadith Ditemui</div>
    <div class="col-lg-4 mb-4">
      <div class="hadith-card">
        <div class="hadith-content-wrapper">
          <a href="https://myhadith.islam.gov.my/hadith/1125" class="hadith-title">Setiap Amalan Bergantung pada Niat</a>
          <div class="arabic-text">إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ</div>
          <div class="malay-text">Daripada Umar bin al-Khattab RA bahawa Rasulullah SAW bersabda...</div>
        </div>
        <div class="hadith-meta-wrapper">
          <div class="hadith-source">Koleksi: Sahih Al-Bukhari</div>
          <div class="text-muted small">Perawi: Umar bin al-Khattab RA</div>
          <span class="status-badge status-sahih">Sahih</span>
        </div>
      </div>
    </div>
  `
  assert.equal(parseSearchTotalCount(sampleHtml), 584)
  const items = parseSearchCardsHtml(sampleHtml)
  assert.equal(items.length, 1)
  assert.equal(items[0].id, 1125)
  assert.equal(items[0].title, 'Setiap Amalan Bergantung pada Niat')
  assert.equal(items[0].collection, 'Sahih Al-Bukhari')
  assert.equal(items[0].perawi, 'Umar bin al-Khattab RA')
  assert.equal(items[0].status, 'Sahih')
  assert.equal(items[0].sourceUrl, 'https://myhadith.islam.gov.my/hadith/1125')
})

test('parseHadithDetailHtml extracts matan, maksud, takhrij, penghayatan, and metadata even with nested divs', () => {
  const detailHtml = `
    <main>
      <h2 class="hadith-card-title">Setiap Amalan Bergantung pada Niat</h2>
      <div class="content-section">
        <h3 class="section-title">Matan</h3>
        <div class="arabic-text"><div class="style-matan"><strong>إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ</strong></div></div>
      </div>
      <div class="content-section">
        <h3 class="section-title">Maksud Hadith</h3>
        <div class="translation-text">
          <p>Sesungguhnya setiap amalan bergantung pada niat.</p>
          <p><div style="text-align: center;"><b>Takhrij Hadis:</b></div></p>
          <p style="text-align: right;"><strong>أخرجه البخاري رقم (1)</strong></p>
          <div style="text-align: center;"></div>
          <p><b><i>Hadis ini diriwayatkan oleh Imam al-Bukhari no. 1.</i></b></p>
        </div>
      </div>
      <div class="content-section">
        <h3 class="section-title">Penghayatan Hadith</h3>
        <div id="pengajaranContent"><p>Keikhlasan hati adalah syarat utama penerimaan ibadah.</p></div>
      </div>
      <div>Kongsikan Hadith Ini</div>
      <div class="info-item"><span class="info-label">Nombor Hadith</span><span class="info-value">1</span></div>
      <div class="info-item"><span class="info-label">Koleksi</span><span class="info-value">Sahih Al-Bukhari</span></div>
      <div class="info-item"><span class="info-label">Perawi</span><span class="info-value">Umar bin al-Khattab RA</span></div>
      <div class="info-item"><span class="info-label">Status Kesahihan</span><span class="info-value">Sahih</span></div>
    </main>
  `
  const detail = parseHadithDetailHtml(detailHtml, 1125)
  assert.equal(detail.id, 1125)
  assert.equal(detail.title, 'Setiap Amalan Bergantung pada Niat')
  assert.equal(detail.matanArabic, 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ')
  assert.equal(detail.maksudMs, 'Sesungguhnya setiap amalan bergantung pada niat.')
  assert.match(detail.takhrij, /أخرجه البخاري/)
  assert.match(detail.takhrij, /Imam al-Bukhari no\. 1/)
  assert.match(detail.penghayatan, /Keikhlasan hati/)
  assert.equal(detail.metadata.koleksi, 'Sahih Al-Bukhari')
  assert.equal(detail.metadata.status, 'Sahih')
})

test('parseManhalListHtml and parseManhalDetailHtml parse JAKIM Manhal articles', () => {
  const listHtml = `
    <main>
      <div class="card h-100">
        <div class="card-body">
          <h5 class="card-title"><a href="https://myhadith.islam.gov.my/manhal/21">Puasa Bulan Rejab</a></h5>
          <div class="text-muted small flex-grow-1 mb-4">Kupasan hadis tentang puasa Rejab dan Syaaban.</div>
          <i class="far fa-eye me-1"></i> 1,871
        </div>
      </div>
    </main>
  `
  const list = parseManhalListHtml(listHtml)
  assert.equal(list.length, 1)
  assert.equal(list[0].id, 21)
  assert.equal(list[0].title, 'Puasa Bulan Rejab')
  assert.equal(list[0].views, '1,871')

  const detailHtml = `
    <main>
      <h2 class="manhal-card-title">Puasa Bulan Rejab</h2>
      <span>1,872 Tontonan</span>
      <div id="manhalContent" class="content-text"><p>Perenggan pertama.</p><p>Perenggan kedua.</p></div>
      <div class="col-lg-4">Sidebar</div>
    </main>
  `
  const detail = parseManhalDetailHtml(detailHtml, 21)
  assert.equal(detail.title, 'Puasa Bulan Rejab')
  assert.deepEqual(detail.paragraphs, ['Perenggan pertama.', 'Perenggan kedua.'])
})

test('parseIlmuListHtml and parseIlmuDetailHtml parse Jenis Hadith and Glosari entries', () => {
  const glosariListHtml = `
    <main>
      <div class="card h-100">
        <h4 class="card-title"><a href="https://myhadith.islam.gov.my/glosari/13">Al-Isnad (الإسناد)</a></h4>
        <div class="text-muted small flex-grow-1 mb-3">Rangkaian perawi hadis.</div>
        <i class="far fa-eye"></i> 2,650
      </div>
    </main>
  `
  const items = parseIlmuListHtml(glosariListHtml, 'glosari')
  assert.equal(items.length, 1)
  assert.equal(items[0].id, 13)
  assert.equal(items[0].title, 'Al-Isnad (الإسناد)')

  const glosariDetailHtml = `
    <main>
      <div class="summary-info"><h2>Al-Isnad (الإسناد)</h2></div>
      <span>2,650 Tontonan</span>
      <div id="glosariContent">
        <div class="definition-section">
          <div class="definition-label">Definisi Bahasa</div>
          <p>Sandaran atau tempat bergantung.</p>
        </div>
      </div>
      <div class="col-lg-4">Sidebar</div>
    </main>
  `
  const detail = parseIlmuDetailHtml(glosariDetailHtml, 13, 'glosari')
  assert.equal(detail.sections.length, 1)
  assert.equal(detail.sections[0].heading, 'Definisi Bahasa')
  assert.match(detail.sections[0].body, /Sandaran/)
})

test('shouldQueryMyHadith and extractHadithSearchKeywords identify hadith grounding queries', () => {
  assert.equal(shouldQueryMyHadith('Semak kesahihan hadis tentang puasa bulan Rejab'), true)
  assert.equal(shouldQueryMyHadith('Berapakah hasil 2 tambah 2?'), false)
  assert.equal(extractHadithSearchKeywords('Semak kesahihan hadis tentang puasa bulan Rejab'), 'puasa bulan rejab')
})
