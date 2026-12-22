const jasaModel = require('../models/jasa.model');

class JasaController {
    async search(req, res, next) {
        const rawKataKunci = req.query.kata_kunci;
        const rawBatasHarga = req.query.batas_harga;
        const rawPage = req.query.page;
        const rawLimit = req.query.limit;

        let batasHarga = null;
        if (rawBatasHarga !== undefined && rawBatasHarga !== '') {
            batasHarga = Number(rawBatasHarga);
            if (isNaN(batasHarga) || batasHarga < 0) {
                return res.status(400).json({
                    status: 'fail',
                    message: 'Parameter batas_harga harus berupa angka dan bernilai positif (>= 0).'
                });
            }
        }

        let kataKunci = '';
        if (rawKataKunci !== undefined) {
            if (typeof rawKataKunci !== 'string' || rawKataKunci.length > 100) {
                return res.status(400).json({
                    status: 'fail',
                    message: 'Parameter kata_kunci tidak boleh lebih dari 100 karakter.'
                });
            }
            kataKunci = rawKataKunci.trim();
        }

        let page = 1;
        if (rawPage !== undefined && rawPage !== '') {
            page = Number(rawPage);
            if (!Number.isInteger(page) || page < 1) {
                return res.status(400).json({ status: 'fail', message: 'Parameter page harus bilangan bulat >= 1.' });
            }
        }

        let limit = 50;
        if (rawLimit !== undefined && rawLimit !== '') {
            limit = Number(rawLimit);
            if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
                return res.status(400).json({ status: 'fail', message: 'Parameter limit harus bilangan bulat 1..100.' });
            }
        }

        const offset = (page - 1) * limit;

        try {
            const dataJasa = await jasaModel.searchPaginated(kataKunci, batasHarga, limit, offset);
            return res.status(200).json({
                status: 'success',
                page,
                limit,
                total: dataJasa.length,
                data: dataJasa
            });
        } catch (err) {
            return next(err);
        }
    }

    async listMine(req, res, next) {
        try {
            const data = await jasaModel.findByFreelancer(req.user.id_pengguna);
            return res.status(200).json({
                status: 'success',
                total: data.length,
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async detail(req, res, next) {
        const jasaId = Number(req.params.id_jasa);
        if (isNaN(jasaId) || jasaId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID jasa tidak valid.' });
        }

        try {
            const data = await jasaModel.findById(jasaId);
            return res.status(200).json({
                status: 'success',
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async create(req, res, next) {
        const { id_kategori, nama_jasa, deskripsi, harga } = req.body;
        const kategoriNum = Number(id_kategori);
        const hargaNum = Number(harga);

        if (!id_kategori || isNaN(kategoriNum) || kategoriNum <= 0) {
            return res.status(400).json({ status: 'fail', message: 'Field id_kategori harus berupa angka valid.' });
        }
        if (!nama_jasa || typeof nama_jasa !== 'string' || nama_jasa.trim() === '') {
            return res.status(400).json({ status: 'fail', message: 'Field nama_jasa wajib diisi.' });
        }
        if (harga === undefined || isNaN(hargaNum) || hargaNum <= 0) {
            return res.status(400).json({ status: 'fail', message: 'Field harga harus berupa angka lebih dari 0.' });
        }

        try {
            const data = await jasaModel.create(
                req.user.id_pengguna,
                kategoriNum,
                nama_jasa.trim(),
                deskripsi ? String(deskripsi).trim() : null,
                hargaNum
            );
            return res.status(201).json({
                status: 'success',
                message: 'Jasa berhasil dibuat.',
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async update(req, res, next) {
        const jasaId = Number(req.params.id_jasa);
        if (isNaN(jasaId) || jasaId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID jasa tidak valid.' });
        }

        const { id_kategori, nama_jasa, deskripsi, harga } = req.body;
        const kategoriNum = Number(id_kategori);
        const hargaNum = Number(harga);

        if (!id_kategori || isNaN(kategoriNum) || kategoriNum <= 0) {
            return res.status(400).json({ status: 'fail', message: 'Field id_kategori harus berupa angka valid.' });
        }
        if (!nama_jasa || typeof nama_jasa !== 'string' || nama_jasa.trim() === '') {
            return res.status(400).json({ status: 'fail', message: 'Field nama_jasa wajib diisi.' });
        }
        if (harga === undefined || isNaN(hargaNum) || hargaNum <= 0) {
            return res.status(400).json({ status: 'fail', message: 'Field harga harus berupa angka lebih dari 0.' });
        }

        try {
            const data = await jasaModel.update(
                jasaId,
                req.user.id_pengguna,
                kategoriNum,
                nama_jasa.trim(),
                deskripsi ? String(deskripsi).trim() : null,
                hargaNum
            );
            return res.status(200).json({
                status: 'success',
                message: 'Jasa berhasil diperbarui.',
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async remove(req, res, next) {
        const jasaId = Number(req.params.id_jasa);
        if (isNaN(jasaId) || jasaId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID jasa tidak valid.' });
        }

        try {
            const data = await jasaModel.remove(jasaId, req.user.id_pengguna);
            return res.status(200).json({
                status: 'success',
                data
            });
        } catch (err) {
            return next(err);
        }
    }
}

module.exports = new JasaController();
