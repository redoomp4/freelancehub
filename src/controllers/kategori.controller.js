const kategoriModel = require('../models/kategori.model');

class KategoriController {
    async list(req, res, next) {
        try {
            const data = await kategoriModel.list();
            return res.status(200).json({
                status: 'success',
                total: data.length,
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async create(req, res, next) {
        const { nama_kategori } = req.body;
        if (!nama_kategori || typeof nama_kategori !== 'string' || nama_kategori.trim() === '') {
            return res.status(400).json({ status: 'fail', message: 'Field nama_kategori wajib diisi.' });
        }

        try {
            const data = await kategoriModel.create(nama_kategori.trim());
            return res.status(201).json({
                status: 'success',
                message: 'Kategori berhasil dibuat.',
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async update(req, res, next) {
        const kategoriId = Number(req.params.id_kategori);
        if (isNaN(kategoriId) || kategoriId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID kategori tidak valid.' });
        }
        const { nama_kategori } = req.body;
        if (!nama_kategori || typeof nama_kategori !== 'string' || nama_kategori.trim() === '') {
            return res.status(400).json({ status: 'fail', message: 'Field nama_kategori wajib diisi.' });
        }

        try {
            const data = await kategoriModel.update(kategoriId, nama_kategori.trim());
            return res.status(200).json({
                status: 'success',
                message: 'Kategori berhasil diperbarui.',
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async remove(req, res, next) {
        const kategoriId = Number(req.params.id_kategori);
        if (isNaN(kategoriId) || kategoriId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID kategori tidak valid.' });
        }

        try {
            const data = await kategoriModel.remove(kategoriId);
            return res.status(200).json({
                status: 'success',
                data
            });
        } catch (err) {
            return next(err);
        }
    }
}

module.exports = new KategoriController();
