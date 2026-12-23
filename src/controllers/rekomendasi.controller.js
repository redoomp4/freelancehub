const rekomendasiModel = require('../models/rekomendasi.model');

class RekomendasiController {
    async list(req, res, next) {
        const rawKategori = req.query.id_kategori;
        try {
            if (rawKategori !== undefined && rawKategori !== '') {
                const katId = Number(rawKategori);
                if (!Number.isInteger(katId) || katId <= 0) {
                    return res.status(400).json({ status: 'fail', message: 'Parameter id_kategori harus bilangan bulat > 0.' });
                }
                const data = await rekomendasiModel.previewByCategory(katId);
                return res.status(200).json({
                    status: 'success',
                    mode: 'preview (tidak disimpan)',
                    total: data.length,
                    data
                });
            }

            const data = await rekomendasiModel.findByClient(req.user.id_pengguna);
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
        const { id_kategori } = req.body;
        if (!id_kategori || isNaN(Number(id_kategori))) {
            return res.status(400).json({ status: 'fail', message: 'id_kategori wajib diisi berupa angka.' });
        }

        try {
            const data = await rekomendasiModel.create(req.user.id_pengguna, Number(id_kategori));
            return res.status(201).json({
                status: 'success',
                message: 'Rekomendasi jasa berhasil dibuat.',
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async remove(req, res, next) {
        const rekId = Number(req.params.id_rekomendasi);
        if (isNaN(rekId) || rekId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID rekomendasi tidak valid.' });
        }

        try {
            const data = await rekomendasiModel.remove(rekId, req.user.id_pengguna);
            return res.status(200).json({
                status: 'success',
                data
            });
        } catch (err) {
            return next(err);
        }
    }
}

module.exports = new RekomendasiController();
