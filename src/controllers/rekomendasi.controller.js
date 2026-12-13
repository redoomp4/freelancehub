const rekomendasiModel = require('../models/rekomendasi.model');

class RekomendasiController {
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
}

module.exports = new RekomendasiController();
