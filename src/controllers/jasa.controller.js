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
}

module.exports = new JasaController();
