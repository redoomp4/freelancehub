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

        // ============================================================
        // 1. BLACK-BOX & BOUNDARY TESTING: STORED FUNCTIONS
        // ============================================================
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

        // ============================================================
        // 2. WHITE-BOX TESTING: STORED PROCEDURES & TRIGGERS (SQL LAYER)
        // ============================================================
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

        const [[pesLogs]] = await conn.query(`SELECT COUNT(*) AS cnt FROM log_aktivitas WHERE tabel_terkait = 'pesanan' AND id_referensi = ?`, [pesId]);
        recordResult('White-Box (Procedure)', 'WB-PR-07', 'membuat_pesanan, mengkonfirmasi_pesanan, memberikan_rating & branches', pastDateErr.ok && rateEarlyErr.ok && bolehBefore.ok === 1 && bolehAfter.ok === 0 && dupRateErr.ok);
        recordResult('Trigger (Side-Effect)', 'TG-02', 'trg_pesanan_after_insert & trg_pesanan_after_update (3 log entries)', pesLogs.cnt === 3);

        // Pesanan ke-2: membatalkan_pesanan & menghapus_pesanan
        const [resPes2] = await conn.query(`CALL membuat_pesanan(?, ?, DATE_ADD(CURRENT_DATE, INTERVAL 3 DAY))`, [klId, jasaId]);
        const pesId2 = resPes2[0][0].id_pesanan;
        cleanupLogRefIds.push(pesId2);
        const delActiveErr = await expectSqlError(() => conn.query(`CALL menghapus_pesanan(?, ?)`, [pesId2, klId]), 'batalkan dulu');
        const unrelatedCancelErr = await expectSqlError(() => conn.query(`CALL membatalkan_pesanan(?, 5)`, [pesId2]), 'tidak terkait');
        await conn.query(`CALL membatalkan_pesanan(?, ?)`, [pesId2, flId]);
        await conn.query(`CALL menghapus_pesanan(?, ?)`, [pesId2, klId]);
        const [[sisaPes2]] = await conn.query(`SELECT COUNT(*) AS cnt FROM pesanan WHERE id_pesanan = ?`, [pesId2]);
        recordResult('White-Box (Procedure)', 'WB-PR-08', 'membatalkan_pesanan & menghapus_pesanan', delActiveErr.ok && unrelatedCancelErr.ok && sisaPes2.cnt === 0);

        // menghapus_kategori
        const usedKatErr = await expectSqlError(() => conn.query(`CALL menghapus_kategori(1)`), 'masih dipakai jasa');
        const [insKat] = await conn.query(`INSERT INTO kategori (nama_kategori) VALUES (?)`, [`Kat Uji ${ts}`]);
        dummyKatId = insKat.insertId;
        await conn.query(`CALL menghapus_kategori(?)`, [dummyKatId]);
        dummyKatId = null;
        recordResult('White-Box (Procedure)', 'WB-PR-09', 'menghapus_kategori (dipakai ditolak, kosong dihapus)', usedKatErr.ok);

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

        // ============================================================
        // 3. END-TO-END REST API TESTING (SELARAS USE CASE + AUTH + CASCADE)
        // ============================================================
        const apiFlEmail = `api.fl.${ts}@gmail.com`;
        const apiKlEmail = `api.kl.${ts}@gmail.com`;

        // Security Header Helmet
        const rootRes = await apiReq(baseUrl, 'GET', '/');
        recordResult('Security (Express)', 'API-SEC-01', 'Helmet security header (x-content-type-options: nosniff)', rootRes.status === 200 && rootRes.headers.get('x-content-type-options') === 'nosniff');

        // Use Case: Membuat Akun (POST /api/pengguna) -> bcrypt hash
        const regFl = await apiReq(baseUrl, 'POST', '/api/pengguna', { nama: 'API Freelancer', email: apiFlEmail, kata_sandi: 'rahasia123', peran: 'Freelancer' });
        const regKl = await apiReq(baseUrl, 'POST', '/api/pengguna', { nama: 'API Klien', email: apiKlEmail, kata_sandi: 'rahasia123', peran: 'Klien' });
        const apiFlId = regFl.body.data.id_pengguna;
        const apiKlId = regKl.body.data.id_pengguna;
        cleanupLogRefIds.push(apiFlId, apiKlId);

        const [[hashRow]] = await conn.query(`SELECT kata_sandi FROM pengguna WHERE id_pengguna = ?`, [apiFlId]);
        recordResult('REST API (Use Case 6)', 'API-UC6-01', 'POST /api/pengguna buat akun & simpan bcrypt hash', regFl.status === 201 && regKl.status === 201 && hashRow.kata_sandi.startsWith('$2'));

        // Login JWT & Error 401
        const badLogin = await apiReq(baseUrl, 'POST', '/api/auth/login', { email: apiFlEmail, kata_sandi: 'salah' });
        const loginFl = await apiReq(baseUrl, 'POST', '/api/auth/login', { email: apiFlEmail, kata_sandi: 'rahasia123' });
        const loginKl = await apiReq(baseUrl, 'POST', '/api/auth/login', { email: apiKlEmail, kata_sandi: 'rahasia123' });
        const loginLegacy = await apiReq(baseUrl, 'POST', '/api/auth/login', { email: 'siti@gmail.com', kata_sandi: '123456' });
        const tokenFl = loginFl.body.token;
        const tokenKl = loginKl.body.token;
        recordResult('REST API (Auth)', 'API-AUTH-01', 'POST /api/auth/login (JWT bcrypt, legacy SHA2, & 401 salah sandi)', badLogin.status === 401 && loginFl.status === 200 && Boolean(tokenFl) && loginLegacy.status === 200);

        // Proteksi 401 tanpa token & 403 Freelancer mencoba memesan sebagai Klien
        const futureDate = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
        const noTok = await apiReq(baseUrl, 'POST', '/api/pesanan', { id_jasa: 1, batas_waktu: futureDate });
        const wrongRole = await apiReq(baseUrl, 'POST', '/api/pesanan', { id_jasa: 1, batas_waktu: futureDate }, tokenFl);
        recordResult('REST API (RBAC)', 'API-AUTH-02', 'Proteksi 401 tanpa token & 403 Freelancer tidak boleh buat pesanan Klien', noTok.status === 401 && wrongRole.status === 403);

        // Use Case 1: Mencari Jasa Freelancer (GET /api/jasa)
        const getJasaPage = await apiReq(baseUrl, 'GET', '/api/jasa?kata_kunci=website&batas_harga=1000000&page=1&limit=2');
        const getJasaBad = await apiReq(baseUrl, 'GET', '/api/jasa?batas_harga=-10');
        recordResult('REST API (Use Case 1)', 'API-UC1-01', 'GET /api/jasa (paginated 200 OK & validasi 400)', getJasaPage.status === 200 && getJasaPage.body.data.length <= 2 && getJasaBad.status === 400);

        // Use Case 2: Mendapatkan Rekomendasi Jasa Freelancer (POST /api/rekomendasi)
        const postRek = await apiReq(baseUrl, 'POST', '/api/rekomendasi', { id_kategori: 1 }, tokenKl);
        recordResult('REST API (Use Case 2)', 'API-UC2-01', 'POST /api/rekomendasi hasilkan rekomendasi & simpan ke rekomendasi_ai', postRek.status === 201 && Boolean(postRek.body.data.id_rekomendasi));

        // Buat jasa untuk API Freelancer (via SQL) agar bisa dites cascade delete via API
        const [resApiJasa] = await conn.query(`CALL membuat_jasa(?, 1, ?, 'Jasa untuk uji API cascade', 300000)`, [apiFlId, `API Jasa ${ts}`]);
        const apiJasaId = resApiJasa[0][0].id_jasa;
        cleanupLogRefIds.push(apiJasaId);

        // Use Case 3, 4, 5: Membuat Pesanan -> Cek Pesanan (GET) -> Konfirmasi Selesai -> Memberikan Rating
        const postPes = await apiReq(baseUrl, 'POST', '/api/pesanan', { id_jasa: apiJasaId, batas_waktu: futureDate }, tokenKl);
        const apiPesId = postPes.body.data.id_pesanan;
        cleanupLogRefIds.push(apiPesId);
        const getPes = await apiReq(baseUrl, 'GET', '/api/pesanan', null, tokenKl);
        const patchDone = await apiReq(baseUrl, 'PATCH', `/api/pesanan/${apiPesId}`, { status: 'Selesai' }, tokenKl);
        const patchRate = await apiReq(baseUrl, 'PATCH', `/api/pesanan/${apiPesId}`, { skor_rating: 5.0 }, tokenKl);
        recordResult('REST API (Use Case 3-5)', 'API-UC35-01', 'POST & GET /api/pesanan -> PATCH Selesai -> PATCH Rating', postPes.status === 201 && getPes.status === 200 && getPes.body.total >= 1 && patchDone.status === 200 && patchRate.status === 200);

        // Demo Cascade Delete Freelancer via API (DELETE /api/pengguna/:id)
        const delApiFl = await apiReq(baseUrl, 'DELETE', `/api/pengguna/${apiFlId}`, null, tokenFl);
        const [[apiSisaJasa]] = await conn.query(`SELECT COUNT(*) AS cnt FROM jasa WHERE id_jasa = ?`, [apiJasaId]);
        const [[apiSisaPes]] = await conn.query(`SELECT COUNT(*) AS cnt FROM pesanan WHERE id_pesanan = ?`, [apiPesId]);
        const [[apiDelLog]] = await conn.query(`SELECT COUNT(*) AS cnt FROM log_aktivitas WHERE tabel_terkait = 'pengguna' AND id_referensi = ? AND aksi = 'DELETE'`, [apiFlId]);
        recordResult(
            'REST API (Cascade)',
            'API-DEL-01',
            'DELETE /api/pengguna/:id cascade jasa+pesanan & catat log_aktivitas',
            delApiFl.status === 200 && apiSisaJasa.cnt === 0 && apiSisaPes.cnt === 0 && apiDelLog.cnt === 1
        );

        await apiReq(baseUrl, 'DELETE', `/api/pengguna/${apiKlId}`, null, tokenKl);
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
