const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

const results = [];

function recordResult(category, id, name, passed, detail = '') {
    results.push({ category, id, name, status: passed ? 'PASS' : 'FAIL', detail });
}

async function expectSqlError(fn, expectedMessagePart) {
    try {
        await fn();
        return { ok: false, detail: 'Ekspektasi error SQL, tetapi query justru sukses' };
    } catch (err) {
        const msg = err.message || '';
        const matched = !expectedMessagePart || msg.toLowerCase().includes(expectedMessagePart.toLowerCase());
        return {
            ok: matched,
            detail: matched ? `Error sesuai: "${msg}"` : `Pesan error tidak cocok: "${msg}"`
        };
    }
}

async function apiReq(baseUrl, method, path, body = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, headers: res.headers, body: json };
}

async function runTests() {
    let conn;
    const ts = Date.now();
    const baseUrl = `http://localhost:${process.env.PORT || 3000}`;

    const cleanupLogRefIds = [];
    let dummyKatId = null;

    try {
        conn = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.TEST_DB_USER || 'root',
            password: process.env.TEST_DB_PASSWORD !== undefined ? process.env.TEST_DB_PASSWORD : '',
            database: process.env.DB_NAME || 'freelancehub'
        });

        console.log(`Terhubung ke MySQL (${process.env.DB_NAME || 'freelancehub'}) — Menjalankan Full White-Box & Black-Box Suite...\n`);

        const [[fnEmail]] = await conn.query(
            `SELECT cek_email_terdaftar('ridho@gmail.com') AS ada, cek_email_terdaftar('no_${ts}@gmail.com') AS tidakAda`
        );
        recordResult('Black-Box (Function)', 'BB-FN-01', 'cek_email_terdaftar valid & non-existent', fnEmail.ada === 1 && fnEmail.tidakAda === 0);

        const [[fnRating]] = await conn.query(
            `SELECT cek_rating(1.0) AS minOk, cek_rating(5.0) AS maxOk, cek_rating(0.9) AS lowFail, cek_rating(5.1) AS highFail`
        );
        recordResult('Black-Box (Function)', 'BB-FN-02', 'cek_rating boundary (0.9, 1.0, 5.0, 5.1)', fnRating.minOk === 1 && fnRating.maxOk === 1 && fnRating.lowFail === 0 && fnRating.highFail === 0);

        const [[fnHarga]] = await conn.query(
            `SELECT cek_harga_valid(1) AS minOk, cek_harga_valid(0) AS zeroFail, cek_harga_valid(-500) AS negFail, cek_harga_valid(NULL) AS nullFail`
        );
        recordResult('Black-Box (Function)', 'BB-FN-03', 'cek_harga_valid boundary (1, 0, -500, NULL)', fnHarga.minOk === 1 && fnHarga.zeroFail === 0 && fnHarga.negFail === 0 && fnHarga.nullFail === 0);

        const [[fnKat]] = await conn.query(`SELECT cek_kategori(1) AS ada, cek_kategori(99999) AS tdk, hitung_total_harga(1) AS hrg`);
        recordResult('Black-Box (Function)', 'BB-FN-04', 'cek_kategori & hitung_total_harga', fnKat.ada === 1 && fnKat.tdk === 0 && Number(fnKat.hrg) === 750000);

        const flEmail = `fl.sql.${ts}@gmail.com`;
        const klEmail = `kl.sql.${ts}@gmail.com`;

        const [resFl] = await conn.query(`CALL membuat_akun(?, ?, '123456', 'Freelancer')`, ['SQL Freelancer', flEmail]);
        const flId = resFl[0][0].id_pengguna;
        cleanupLogRefIds.push(flId);

        const [resKl] = await conn.query(`CALL membuat_akun(?, ?, '123456', 'Klien')`, ['SQL Klien', klEmail]);
        const klId = resKl[0][0].id_pengguna;
        cleanupLogRefIds.push(klId);
        recordResult('White-Box (Procedure)', 'WB-PR-01', 'membuat_akun jalur sukses (Freelancer & Klien)', Boolean(flId && klId));

        const dupErr = await expectSqlError(() => conn.query(`CALL membuat_akun('Dup', ?, '123456', 'Klien')`, [flEmail]), 'Email sudah digunakan');
        recordResult('White-Box (Procedure)', 'WB-PR-02', 'membuat_akun cabang email duplikat', dupErr.ok, dupErr.detail);

        const roleErr = await expectSqlError(() => conn.query(`CALL membuat_akun('Adm', ?, '123456', 'Admin')`, [`adm.${ts}@gmail.com`]), 'Peran harus Klien');
        recordResult('White-Box (Procedure)', 'WB-PR-03', 'membuat_akun cabang peran tidak valid', roleErr.ok, roleErr.detail);

        const [[fnRole]] = await conn.query(`SELECT cek_freelancer(?) AS isFl, cek_klien(?) AS isKl, cek_freelancer(?) AS klAsFl`, [flId, klId, klId]);
        recordResult('Black-Box (Function)', 'BB-FN-05', 'cek_freelancer & cek_klien', fnRole.isFl === 1 && fnRole.isKl === 1 && fnRole.klAsFl === 0);

        // mengubah_pengguna
        const badOldPassErr = await expectSqlError(
            () => conn.query(`CALL mengubah_pengguna(?, 'SQL Klien', ?, 'salah123', 'baru1234')`, [klId, klEmail]),
            'Kata sandi lama salah'
        );
        const [updUserRes] = await conn.query(`CALL mengubah_pengguna(?, 'SQL Klien Edit', ?, '123456', 'baru1234')`, [klId, klEmail]);
        recordResult('White-Box (Procedure)', 'WB-PR-04', 'mengubah_pengguna (sandi lama salah & ubah sukses)', badOldPassErr.ok && updUserRes[0][0].status_kata_sandi === 'Diubah');

        // Jasa CRUD & validasi
        const badHargaErr = await expectSqlError(() => conn.query(`CALL membuat_jasa(?, 1, 'Nol', 'Desc', 0)`, [flId]), 'Harga harus lebih dari 0');
        const [resJasa] = await conn.query(`CALL membuat_jasa(?, 1, ?, 'Desc SQL', 350000)`, [flId, `Jasa SQL ${ts}`]);
        const jasaId = resJasa[0][0].id_jasa;
        cleanupLogRefIds.push(jasaId);

        const wrongOwnerJasaErr = await expectSqlError(() => conn.query(`CALL mengubah_jasa(?, ?, 1, 'Hack', 'Desc', 100000)`, [jasaId, klId]), 'bukan milik freelancer');
        const [updJasa] = await conn.query(`CALL mengubah_jasa(?, ?, 1, ?, 'Desc Edited', 450000)`, [jasaId, flId, `Jasa SQL Edit ${ts}`]);
        const [[jasaLog]] = await conn.query(`SELECT COUNT(*) AS cnt FROM log_aktivitas WHERE tabel_terkait = 'jasa' AND id_referensi = ? AND aksi = 'INSERT'`, [jasaId]);
        recordResult('White-Box (Procedure)', 'WB-PR-05', 'membuat_jasa & mengubah_jasa + cek owner', badHargaErr.ok && wrongOwnerJasaErr.ok && Number(updJasa[0][0].harga) === 450000);
        recordResult('Trigger (Side-Effect)', 'TG-01', 'trg_jasa_after_insert otomatis isi log_aktivitas', jasaLog.cnt === 1);

        // Rekomendasi AI + daftar + hapus
        const [recRes] = await conn.query(`CALL mendapatkan_rekomendasi(?, 1)`, [klId]);
        const recId = recRes[0][0].id_rekomendasi;
        const [listRec] = await conn.query(`CALL daftar_rekomendasi(?)`, [klId]);
        await conn.query(`CALL menghapus_rekomendasi(?, ?)`, [recId, klId]);
        const [listRecAfter] = await conn.query(`CALL daftar_rekomendasi(?)`, [klId]);
        recordResult('White-Box (Procedure)', 'WB-PR-06', 'mendapatkan_rekomendasi, daftar_rekomendasi & menghapus_rekomendasi', listRec[0].length === 1 && listRecAfter[0].length === 0);

        // Pesanan: past deadline, buat, konfirmasi, rating, trigger log
        const pastDateErr = await expectSqlError(() => conn.query(`CALL membuat_pesanan(?, ?, DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY))`, [klId, jasaId]), 'sebelum hari ini');
        const [resPes] = await conn.query(`CALL membuat_pesanan(?, ?, DATE_ADD(CURRENT_DATE, INTERVAL 7 DAY))`, [klId, jasaId]);
        const pesId = resPes[0][0].id_pesanan;
        cleanupLogRefIds.push(pesId);

        const rateEarlyErr = await expectSqlError(() => conn.query(`CALL memberikan_rating(?, ?, 5.0)`, [pesId, klId]), 'Pesanan belum Selesai');
        await conn.query(`CALL mengkonfirmasi_pesanan(?, ?)`, [pesId, klId]);
        const [[bolehBefore]] = await conn.query(`SELECT cek_pesanan_boleh_rating(?, ?) AS ok`, [pesId, klId]);
        await conn.query(`CALL memberikan_rating(?, ?, 4.5)`, [pesId, klId]);
        const [[bolehAfter]] = await conn.query(`SELECT cek_pesanan_boleh_rating(?, ?) AS ok`, [pesId, klId]);
        const dupRateErr = await expectSqlError(() => conn.query(`CALL memberikan_rating(?, ?, 4.0)`, [pesId, klId]), 'sudah diberi rating');
        const doubleConfirmErr = await expectSqlError(() => conn.query(`CALL mengkonfirmasi_pesanan(?, ?)`, [pesId, klId]), 'tidak berstatus Diproses');

        const [[pesLogs]] = await conn.query(`SELECT COUNT(*) AS cnt FROM log_aktivitas WHERE tabel_terkait = 'pesanan' AND id_referensi = ?`, [pesId]);
        recordResult('White-Box (Procedure)', 'WB-PR-07', 'membuat_pesanan, mengkonfirmasi_pesanan, memberikan_rating & branches', pastDateErr.ok && rateEarlyErr.ok && bolehBefore.ok === 1 && bolehAfter.ok === 0 && dupRateErr.ok);
        recordResult('Trigger (Side-Effect)', 'TG-02', 'trg_pesanan_after_insert & trg_pesanan_after_update (3 log entries)', pesLogs.cnt === 3);

        const [resPes2] = await conn.query(`CALL membuat_pesanan(?, ?, DATE_ADD(CURRENT_DATE, INTERVAL 3 DAY))`, [klId, jasaId]);
        const pesId2 = resPes2[0][0].id_pesanan;
        cleanupLogRefIds.push(pesId2);
        const flFinishErr = await expectSqlError(() => conn.query(`CALL mengubah_status_pesanan(?, ?, 'Selesai')`, [pesId2, flId]), 'Hanya klien');
        recordResult('White-Box (Procedure)', 'WB-PR-11', 'double konfirmasi ditolak & freelancer ditolak menyelesaikan pesanan', doubleConfirmErr.ok && flFinishErr.ok);

        const unrelatedCancelErr = await expectSqlError(() => conn.query(`CALL membatalkan_pesanan(?, 5)`, [pesId2]), 'tidak terkait');
        await conn.query(`CALL membatalkan_pesanan(?, ?)`, [pesId2, flId]);
        await conn.query(`CALL menghapus_pesanan(?, ?)`, [pesId2, klId]);
        const [[sisaPes2]] = await conn.query(`SELECT COUNT(*) AS cnt FROM pesanan WHERE id_pesanan = ?`, [pesId2]);

        const [resPesActive] = await conn.query(`CALL membuat_pesanan(?, ?, DATE_ADD(CURRENT_DATE, INTERVAL 4 DAY))`, [klId, jasaId]);
        const pesIdActive = resPesActive[0][0].id_pesanan;
        cleanupLogRefIds.push(pesIdActive);
        await conn.query(`CALL menghapus_pesanan(?, ?)`, [pesIdActive, klId]);
        const [[sisaPesActive]] = await conn.query(`SELECT COUNT(*) AS cnt FROM pesanan WHERE id_pesanan = ?`, [pesIdActive]);
        recordResult('White-Box (Procedure)', 'WB-PR-08', 'membatalkan_pesanan & hard delete pesanan (Dibatalkan & Diproses)', unrelatedCancelErr.ok && sisaPes2.cnt === 0 && sisaPesActive.cnt === 0);

        // menghapus_kategori (Hard Delete + Cascade ke jasa via trigger)
        const [insKat] = await conn.query(`INSERT INTO kategori (nama_kategori) VALUES (?)`, [`Kat Uji ${ts}`]);
        dummyKatId = insKat.insertId;
        cleanupLogRefIds.push(dummyKatId);
        const [resKatJasa] = await conn.query(`CALL membuat_jasa(?, ?, ?, 'Jasa ikut terhapus kategori', 150000)`, [flId, dummyKatId, `Jasa Kat ${ts}`]);
        const katJasaId = resKatJasa[0][0].id_jasa;
        cleanupLogRefIds.push(katJasaId);
        await conn.query(`CALL menghapus_kategori(?)`, [dummyKatId]);
        const [[sisaKat]] = await conn.query(`SELECT COUNT(*) AS cnt FROM kategori WHERE id_kategori = ?`, [dummyKatId]);
        const [[sisaKatJasa]] = await conn.query(`SELECT COUNT(*) AS cnt FROM jasa WHERE id_jasa = ?`, [katJasaId]);
        const [[katDelLog]] = await conn.query(`SELECT COUNT(*) AS cnt FROM log_aktivitas WHERE tabel_terkait = 'kategori' AND id_referensi = ? AND aksi = 'DELETE'`, [dummyKatId]);
        dummyKatId = null;
        recordResult('White-Box (Procedure)', 'WB-PR-09', 'menghapus_kategori (hard delete cascade jasa + log trigger)', sisaKat.cnt === 0 && sisaKatJasa.cnt === 0 && katDelLog.cnt === 1);

        // menghapus_jasa cascade ke pesanan aktif
        const [resJasaDel] = await conn.query(`CALL membuat_jasa(?, 1, ?, 'Akan dihapus', 200000)`, [flId, `Jasa Cascade ${ts}`]);
        const jasaDelId = resJasaDel[0][0].id_jasa;
        cleanupLogRefIds.push(jasaDelId);
        const [resPesJasaDel] = await conn.query(`CALL membuat_pesanan(?, ?, DATE_ADD(CURRENT_DATE, INTERVAL 5 DAY))`, [klId, jasaDelId]);
        const pesJasaDelId = resPesJasaDel[0][0].id_pesanan;
        cleanupLogRefIds.push(pesJasaDelId);
        const [delJasaRes] = await conn.query(`CALL menghapus_jasa(?, ?)`, [jasaDelId, flId]);
        const [[sisaPesJasaDel]] = await conn.query(`SELECT COUNT(*) AS cnt FROM pesanan WHERE id_pesanan = ?`, [pesJasaDelId]);
        recordResult('Cascade Delete', 'CD-01', 'menghapus_jasa otomatis hapus pesanan terkait', delJasaRes[0][0].pesanan_ikut_terhapus === 1 && sisaPesJasaDel.cnt === 0);

        // menghapus_pengguna (Freelancer) -> Cascade jasa & pesanan + log_aktivitas
        const [delFlRes] = await conn.query(`CALL menghapus_pengguna(?)`, [flId]);
        const [[sisaFl]] = await conn.query(`SELECT COUNT(*) AS cnt FROM pengguna WHERE id_pengguna = ?`, [flId]);
        const [[sisaJasa]] = await conn.query(`SELECT COUNT(*) AS cnt FROM jasa WHERE id_jasa = ?`, [jasaId]);
        const [[sisaPes]] = await conn.query(`SELECT COUNT(*) AS cnt FROM pesanan WHERE id_pesanan = ?`, [pesId]);
        const [[delLog]] = await conn.query(`SELECT COUNT(*) AS cnt FROM log_aktivitas WHERE tabel_terkait = 'pengguna' AND id_referensi = ? AND aksi = 'DELETE'`, [flId]);
        recordResult(
            'Cascade + Trigger',
            'CD-02',
            'Hapus Freelancer: cascade jasa & pesanan + catat ke log_aktivitas',
            sisaFl.cnt === 0 && sisaJasa.cnt === 0 && sisaPes.cnt === 0 && delLog.cnt === 1,
            `jasa=${delFlRes[0][0].jasa_ikut_terhapus}, pesanan=${delFlRes[0][0].pesanan_ikut_terhapus}`
        );

        await conn.query(`CALL menghapus_pengguna(?)`, [klId]);

        const sqlBadLogin = await expectSqlError(() => conn.query(`CALL login_pengguna('siti@gmail.com', 'salah')`), 'Email atau kata sandi salah');
        await conn.query(`CALL login_pengguna('siti@gmail.com', '123456')`);
        const [[loginVar]] = await conn.query(`SELECT @id_login AS id`);
        await conn.query(`CALL logout_pengguna(4)`);
        const [[logoutVar]] = await conn.query(`SELECT @id_login AS id`);
        const dupLogoutErr = await expectSqlError(() => conn.query(`CALL logout_pengguna(4)`), 'tidak sedang login');
        recordResult('White-Box (Procedure)', 'WB-PR-10', 'login_pengguna & logout_pengguna SQL procedure branches', sqlBadLogin.ok && loginVar.id === 4 && logoutVar.id === null && dupLogoutErr.ok);

        const [resTempKl] = await conn.query(`CALL membuat_akun(?, ?, '123456', 'Klien')`, ['Klien Cascade', `kl.casc.${ts}@gmail.com`]);
        const tempKlId = resTempKl[0][0].id_pengguna;
        cleanupLogRefIds.push(tempKlId);
        const [resTempRek] = await conn.query(`CALL mendapatkan_rekomendasi(?, 1)`, [tempKlId]);
        const tempRekId = resTempRek[0][0].id_rekomendasi;
        const [resTempPes] = await conn.query(`CALL membuat_pesanan(?, 1, DATE_ADD(CURRENT_DATE, INTERVAL 5 DAY))`, [tempKlId]);
        const tempPesId = resTempPes[0][0].id_pesanan;
        cleanupLogRefIds.push(tempPesId);
        await conn.query(`CALL menghapus_pengguna(?)`, [tempKlId]);
        const [[sisaTempKl]] = await conn.query(`SELECT COUNT(*) AS cnt FROM pengguna WHERE id_pengguna = ?`, [tempKlId]);
        const [[sisaTempPes]] = await conn.query(`SELECT COUNT(*) AS cnt FROM pesanan WHERE id_pesanan = ?`, [tempPesId]);
        const [[sisaTempRek]] = await conn.query(`SELECT COUNT(*) AS cnt FROM rekomendasi_ai WHERE id_rekomendasi = ?`, [tempRekId]);
        const [[jasaUtuh]] = await conn.query(`SELECT COUNT(*) AS cnt FROM jasa WHERE id_jasa = 1`);
        const [[delKlLog]] = await conn.query(`SELECT COUNT(*) AS cnt FROM log_aktivitas WHERE tabel_terkait = 'pengguna' AND id_referensi = ? AND aksi = 'DELETE'`, [tempKlId]);
        recordResult('Cascade Delete', 'CD-03', 'Hapus Klien: cascade pesanan & rekomendasi_ai (jasa tetap utuh) + log', sisaTempKl.cnt === 0 && sisaTempPes.cnt === 0 && sisaTempRek.cnt === 0 && jasaUtuh.cnt === 1 && delKlLog.cnt === 1);

        const apiFlEmail = `api.fl.${ts}@gmail.com`;
        const apiKlEmail = `api.kl.${ts}@gmail.com`;
        const apiKl2Email = `api.kl2.${ts}@gmail.com`;

        const rootRes = await apiReq(baseUrl, 'GET', '/');
        recordResult('Security (Express)', 'API-SEC-01', 'Helmet security header (x-content-type-options: nosniff)', rootRes.status === 200 && rootRes.headers.get('x-content-type-options') === 'nosniff');

        const regFl = await apiReq(baseUrl, 'POST', '/pengguna', { nama: 'API Freelancer', email: apiFlEmail, kata_sandi: 'rahasia123', peran: 'Freelancer' });
        const regKl = await apiReq(baseUrl, 'POST', '/pengguna', { nama: 'API Klien', email: apiKlEmail, kata_sandi: 'rahasia123', peran: 'Klien' });
        const regKl2 = await apiReq(baseUrl, 'POST', '/pengguna', { nama: 'API Klien 2', email: apiKl2Email, kata_sandi: 'rahasia123', peran: 'Klien' });
        const apiFlId = regFl.body.data.id_pengguna;
        const apiKlId = regKl.body.data.id_pengguna;
        const apiKl2Id = regKl2.body.data.id_pengguna;
        cleanupLogRefIds.push(apiFlId, apiKlId, apiKl2Id);

        const valShortPass = await apiReq(baseUrl, 'POST', '/pengguna', { nama: 'Short', email: `s.${ts}@gmail.com`, kata_sandi: '123', peran: 'Klien' });
        const valBadEmail = await apiReq(baseUrl, 'POST', '/pengguna', { nama: 'Bad', email: 'bukanemail', kata_sandi: '123456', peran: 'Klien' });
        const valBadRole = await apiReq(baseUrl, 'POST', '/pengguna', { nama: 'Role', email: `r.${ts}@gmail.com`, kata_sandi: '123456', peran: 'Admin' });
        recordResult('REST API (Validation)', 'API-VAL-01', 'POST /pengguna tolak sandi < 6, email invalid, dan peran invalid (400)', valShortPass.status === 400 && valBadEmail.status === 400 && valBadRole.status === 400);

        const [[hashRow]] = await conn.query(`SELECT kata_sandi FROM pengguna WHERE id_pengguna = ?`, [apiFlId]);
        recordResult('REST API (Use Case 6)', 'API-UC6-01', 'POST /pengguna buat akun & simpan bcrypt hash', regFl.status === 201 && regKl.status === 201 && regKl2.status === 201 && hashRow.kata_sandi.startsWith('$2'));

        const badLogin = await apiReq(baseUrl, 'POST', '/login', { email: apiFlEmail, kata_sandi: 'salah' });
        const loginFl = await apiReq(baseUrl, 'POST', '/login', { email: apiFlEmail, kata_sandi: 'rahasia123' });
        const loginKl = await apiReq(baseUrl, 'POST', '/login', { email: apiKlEmail, kata_sandi: 'rahasia123' });
        const loginKl2 = await apiReq(baseUrl, 'POST', '/login', { email: apiKl2Email, kata_sandi: 'rahasia123' });
        const loginLegacy = await apiReq(baseUrl, 'POST', '/login', { email: 'siti@gmail.com', kata_sandi: '123456' });
        const tokenFl = loginFl.body.token;
        const tokenKl = loginKl.body.token;
        const tokenKl2 = loginKl2.body.token;
        recordResult('REST API (Auth)', 'API-AUTH-01', 'POST /login (JWT bcrypt, legacy SHA2, & 401 salah sandi)', badLogin.status === 401 && loginFl.status === 200 && Boolean(tokenFl) && loginLegacy.status === 200);

        const futureDate = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
        const noTok = await apiReq(baseUrl, 'POST', '/pesanan', { id_jasa: 1, batas_waktu: futureDate });
        const wrongRole = await apiReq(baseUrl, 'POST', '/pesanan', { id_jasa: 1, batas_waktu: futureDate }, tokenFl);
        recordResult('REST API (RBAC)', 'API-AUTH-02', 'Proteksi 401 tanpa token & 403 Freelancer tidak boleh buat pesanan Klien', noTok.status === 401 && wrongRole.status === 403);

        const fakeJwtRes = await apiReq(baseUrl, 'GET', '/pesanan', null, 'token_palsu_123');
        const notFoundRes = await apiReq(baseUrl, 'GET', '/endpoint-tidak-ada');
        recordResult('Security (Express)', 'API-SEC-05', 'Token JWT palsu ditolak (401) & route tidak dikenal (404)', fakeJwtRes.status === 401 && notFoundRes.status === 404);

        const getJasaPage = await apiReq(baseUrl, 'GET', '/jasa?kata_kunci=website&batas_harga=1000000&page=1&limit=2');
        const getJasaBad = await apiReq(baseUrl, 'GET', '/jasa?batas_harga=-10');
        recordResult('REST API (Use Case 1)', 'API-UC1-01', 'GET /jasa (paginated 200 OK & validasi 400)', getJasaPage.status === 200 && getJasaPage.body.data.length <= 2 && getJasaBad.status === 400);

        const longKey = 'a'.repeat(101);
        const valLongKey = await apiReq(baseUrl, 'GET', `/jasa?kata_kunci=${longKey}`);
        const valPageZero = await apiReq(baseUrl, 'GET', '/jasa?page=0');
        const valLimitHigh = await apiReq(baseUrl, 'GET', '/jasa?limit=101');
        const valHargaText = await apiReq(baseUrl, 'GET', '/jasa?batas_harga=abc');
        recordResult('REST API (Validation)', 'API-VAL-02', 'GET /jasa tolak kata_kunci > 100, page=0, limit=101, batas_harga=abc (400)', valLongKey.status === 400 && valPageZero.status === 400 && valLimitHigh.status === 400 && valHargaText.status === 400);

        const sqliRes = await apiReq(baseUrl, 'GET', `/jasa?kata_kunci=${encodeURIComponent("' OR 1=1 --")}`);
        const [[jasaCountAfterSqli]] = await conn.query(`SELECT COUNT(*) AS cnt FROM jasa`);
        recordResult('Security (SQLi)', 'API-SEC-04', 'GET /jasa kebal payload SQL Injection (total=0, tabel jasa aman)', sqliRes.status === 200 && sqliRes.body.total === 0 && jasaCountAfterSqli.cnt >= 6);

        const postRek = await apiReq(baseUrl, 'POST', '/rekomendasi', { id_kategori: 1 }, tokenKl);
        const badRekKat = await apiReq(baseUrl, 'POST', '/rekomendasi', { id_kategori: 999 }, tokenKl);
        recordResult('REST API (Use Case 2)', 'API-UC2-01', 'POST /rekomendasi hasilkan rekomendasi & simpan ke rekomendasi_ai', postRek.status === 201 && Boolean(postRek.body.data.id_rekomendasi));

        const [resApiJasa] = await conn.query(`CALL membuat_jasa(?, 1, ?, 'Jasa untuk uji API cascade', 300000)`, [apiFlId, `API Jasa ${ts}`]);
        const apiJasaId = resApiJasa[0][0].id_jasa;
        cleanupLogRefIds.push(apiJasaId);

        const postPes = await apiReq(baseUrl, 'POST', '/pesanan', { id_jasa: apiJasaId, batas_waktu: futureDate }, tokenKl);
        const apiPesId = postPes.body.data.id_pesanan;
        cleanupLogRefIds.push(apiPesId);
        const getPes = await apiReq(baseUrl, 'GET', '/pesanan', null, tokenKl);

        const idorPesanan = await apiReq(baseUrl, 'PATCH', `/pesanan/${apiPesId}`, { status: 'Selesai' }, tokenKl2);
        recordResult('Security (IDOR)', 'API-SEC-02', 'Klien B ditolak mengubah pesanan milik Klien A (400)', idorPesanan.status === 400);

        const idorDeleteUser = await apiReq(baseUrl, 'DELETE', `/pengguna/${apiKlId}`, null, tokenKl2);
        recordResult('Security (IDOR)', 'API-SEC-03', 'User B ditolak menghapus akun User A (403)', idorDeleteUser.status === 403);

        const patchDone = await apiReq(baseUrl, 'PATCH', `/pesanan/${apiPesId}`, { status: 'Selesai' }, tokenKl);
        const valRateHigh = await apiReq(baseUrl, 'PATCH', `/pesanan/${apiPesId}`, { skor_rating: 6.0 }, tokenKl);
        const valRateLow = await apiReq(baseUrl, 'PATCH', `/pesanan/${apiPesId}`, { skor_rating: 0.5 }, tokenKl);
        const valEmptyPatch = await apiReq(baseUrl, 'PATCH', `/pesanan/${apiPesId}`, {}, tokenKl);
        recordResult('REST API (Validation)', 'API-VAL-03', 'PATCH /pesanan tolak rating 6.0, 0.5, body kosong & POST /rekomendasi kat 999 (400)', valRateHigh.status === 400 && valRateLow.status === 400 && valEmptyPatch.status === 400 && badRekKat.status === 400);

        const patchRate = await apiReq(baseUrl, 'PATCH', `/pesanan/${apiPesId}`, { skor_rating: 5.0 }, tokenKl);
        recordResult('REST API (Use Case 3-5)', 'API-UC35-01', 'POST & GET /pesanan -> PATCH Selesai -> PATCH Rating', postPes.status === 201 && getPes.status === 200 && getPes.body.total >= 1 && patchDone.status === 200 && patchRate.status === 200);

        const delApiFl = await apiReq(baseUrl, 'DELETE', `/pengguna/${apiFlId}`, null, tokenFl);
        const [[apiSisaJasa]] = await conn.query(`SELECT COUNT(*) AS cnt FROM jasa WHERE id_jasa = ?`, [apiJasaId]);
        const [[apiSisaPes]] = await conn.query(`SELECT COUNT(*) AS cnt FROM pesanan WHERE id_pesanan = ?`, [apiPesId]);
        const [[apiDelLog]] = await conn.query(`SELECT COUNT(*) AS cnt FROM log_aktivitas WHERE tabel_terkait = 'pengguna' AND id_referensi = ? AND aksi = 'DELETE'`, [apiFlId]);
        recordResult(
            'REST API (Cascade)',
            'API-DEL-01',
            'DELETE /pengguna/:id_pengguna cascade jasa+pesanan & catat log_aktivitas',
            delApiFl.status === 200 && apiSisaJasa.cnt === 0 && apiSisaPes.cnt === 0 && apiDelLog.cnt === 1
        );

        await apiReq(baseUrl, 'DELETE', `/pengguna/${apiKlId}`, null, tokenKl);
        await apiReq(baseUrl, 'DELETE', `/pengguna/${apiKl2Id}`, null, tokenKl2);

        // DCL Least Privilege: Uji 3 user MySQL (1 Admin/API + 2 Klien)
        const dbHost = process.env.DB_HOST || 'localhost';
        const dbName = process.env.DB_NAME || 'freelancehub';
        let adminConn;
        let klien1Conn;
        let klien2Conn;
        try {
            adminConn = await mysql.createConnection({ host: dbHost, user: 'api_freelancer', password: process.env.DB_PASSWORD || 'Rahasia123!', database: dbName });
            const [admKatList] = await adminConn.query(`CALL daftar_kategori()`);
            const [admNewKat] = await adminConn.query(`CALL membuat_kategori(?)`, [`DCL_Kat_${ts}`]);
            const admKatId = admNewKat[0][0].id_kategori;
            cleanupLogRefIds.push(admKatId);
            await adminConn.query(`CALL menghapus_kategori(?)`, [admKatId]);
            const admSelectDenied = await expectSqlError(() => adminConn.query(`SELECT * FROM pengguna`), 'denied');
            recordResult('DCL (Privilege)', 'DCL-01', 'api_freelancer (Admin/API): EXECUTE 28 SP ok & SELECT tabel ditolak', admKatList[0].length >= 5 && admSelectDenied.ok);

            klien1Conn = await mysql.createConnection({ host: dbHost, user: 'klien_1', password: process.env.KLIEN_DB_PASSWORD || 'Klien123!', database: dbName });
            const [k1Jasa] = await klien1Conn.query(`CALL mencari_jasa_paginated('', NULL, 5, 0)`);
            const [k1Pes] = await klien1Conn.query(`CALL mencari_pesanan(4, NULL, NULL)`);
            const k1KatDenied = await expectSqlError(() => klien1Conn.query(`CALL membuat_kategori('HackK1')`), 'execute command denied');
            const k1JasaDenied = await expectSqlError(() => klien1Conn.query(`CALL membuat_jasa(1, 1, 'Hack', 'd', 10000)`), 'execute command denied');
            const k1SelDenied = await expectSqlError(() => klien1Conn.query(`SELECT * FROM pengguna`), 'SELECT command denied');
            recordResult('DCL (Privilege)', 'DCL-02', 'klien_1: SP Klien ok, SP Admin/Freelancer & SELECT tabel ditolak', k1Jasa[0].length >= 1 && Array.isArray(k1Pes[0]) && k1KatDenied.ok && k1JasaDenied.ok && k1SelDenied.ok);

            klien2Conn = await mysql.createConnection({ host: dbHost, user: 'klien_2', password: process.env.KLIEN_DB_PASSWORD || 'Klien123!', database: dbName });
            const [k2Kat] = await klien2Conn.query(`CALL daftar_kategori()`);
            const [k2Pes] = await klien2Conn.query(`CALL mencari_pesanan(5, NULL, NULL)`);
            const k2DelKatDenied = await expectSqlError(() => klien2Conn.query(`CALL menghapus_kategori(1)`), 'execute command denied');
            const k2DelJasaDenied = await expectSqlError(() => klien2Conn.query(`CALL menghapus_jasa(1, 1)`), 'execute command denied');
            const k2DirectDelDenied = await expectSqlError(() => klien2Conn.query(`DELETE FROM pesanan WHERE id_pesanan = 1`), 'DELETE command denied');
            recordResult('DCL (Privilege)', 'DCL-03', 'klien_2: SP Klien ok, SP hapus Admin/Freelancer & DELETE tabel ditolak', k2Kat[0].length >= 5 && Array.isArray(k2Pes[0]) && k2DelKatDenied.ok && k2DelJasaDenied.ok && k2DirectDelDenied.ok);
        } finally {
            if (adminConn) await adminConn.end();
            if (klien1Conn) await klien1Conn.end();
            if (klien2Conn) await klien2Conn.end();
        }
    } catch (err) {
        console.error('\n[ERROR EKSEKUSI TEST]:', err.message);
        process.exitCode = 1;
    } finally {
        if (conn) {
            try {
                if (dummyKatId) await conn.query(`DELETE FROM kategori WHERE id_kategori = ?`, [dummyKatId]);
                if (cleanupLogRefIds.length > 0) {
                    const placeholders = cleanupLogRefIds.map(() => '?').join(',');
                    await conn.query(`DELETE FROM log_aktivitas WHERE id_referensi IN (${placeholders})`, cleanupLogRefIds);
                }
            } catch {
                // ignore cleanup error
            }
            await conn.end();
        }
    }

    if (results.length > 0) {
        console.table(results);
        const failed = results.filter(r => r.status === 'FAIL').length;
        console.log(`\nTotal Pengujian: ${results.length} | PASS: ${results.length - failed} | FAIL: ${failed}`);
        if (failed > 0) process.exitCode = 1;
    }
}

runTests();
