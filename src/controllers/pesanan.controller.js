const pesananModel = require('../models/pesanan.model');

class PesananController {
    async list(req, res, next) {
        const kataKunci = req.query.kata_kunci ? String(req.query.kata_kunci).trim() : null;
        const statusPesanan = req.query.status ? String(req.query.status).trim() : null;

        try {
            const data = await pesananModel.findByClient(req.user.id_pengguna, kataKunci, statusPesanan);
            return res.status(200).json({
                status: 'success',
                total: data.length,
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async listIncoming(req, res, next) {
        const kataKunci = req.query.kata_kunci ? String(req.query.kata_kunci).trim() : null;
        const statusPesanan = req.query.status ? String(req.query.status).trim() : null;

        try {
            const data = await pesananModel.findByFreelancer(req.user.id_pengguna, kataKunci, statusPesanan);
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
        const { id_jasa, batas_waktu } = req.body;
        if (!id_jasa || !batas_waktu) {
            return res.status(400).json({
                status: 'fail',
                message: 'Field id_jasa dan batas_waktu (YYYY-MM-DD) wajib diisi.'
            });
        }

        try {
            const data = await pesananModel.create(req.user.id_pengguna, Number(id_jasa), batas_waktu);
            return res.status(201).json({
                status: 'success',
                message: 'Pesanan berhasil dibuat.',
                data
            });
        } catch (err) {
            return next(err);
        }
    }

    async update(req, res, next) {
        const pesananId = Number(req.params.id_pesanan);
        if (isNaN(pesananId) || pesananId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID pesanan tidak valid.' });
        }

        const { status, skor_rating } = req.body;

        try {
            if (status === 'Selesai') {
                if (req.user.peran !== 'Klien') {
                    return res.status(403).json({
                        status: 'fail',
                        message: 'Hanya klien yang dapat mengkonfirmasi penyelesaian pesanan.'
                    });
                }
                const data = await pesananModel.confirmComplete(pesananId, req.user.id_pengguna);
                return res.status(200).json({
                    status: 'success',
                    message: 'Pesanan berhasil dikonfirmasi Selesai.',
                    data
                });
            }

            if (status === 'Dibatalkan') {
                const data = await pesananModel.cancel(pesananId, req.user.id_pengguna);
                return res.status(200).json({
                    status: 'success',
                    message: 'Pesanan berhasil dibatalkan.',
                    data
                });
            }

            if (skor_rating !== undefined) {
                if (req.user.peran !== 'Klien') {
                    return res.status(403).json({
                        status: 'fail',
                        message: 'Hanya klien yang dapat memberikan rating.'
                    });
                }
                const ratingNum = Number(skor_rating);
                if (isNaN(ratingNum)) {
                    return res.status(400).json({ status: 'fail', message: 'skor_rating harus berupa angka.' });
                }
                const data = await pesananModel.giveRating(pesananId, req.user.id_pengguna, ratingNum);
                return res.status(200).json({
                    status: 'success',
                    message: 'Rating berhasil diberikan.',
                    data
                });
            }

            return res.status(400).json({
                status: 'fail',
                message: 'Kirimkan status ("Selesai" / "Dibatalkan") atau skor_rating (1..5) pada body request.'
            });
        } catch (err) {
            return next(err);
        }
    }

    async remove(req, res, next) {
        const pesananId = Number(req.params.id_pesanan);
        if (isNaN(pesananId) || pesananId <= 0) {
            return res.status(400).json({ status: 'fail', message: 'ID pesanan tidak valid.' });
        }

        try {
            const data = await pesananModel.remove(pesananId, req.user.id_pengguna);
            return res.status(200).json({
                status: 'success',
                data
            });
        } catch (err) {
            return next(err);
        }
    }
}

module.exports = new PesananController();
