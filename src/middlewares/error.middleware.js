function notFoundHandler(req, res) {
    return res.status(404).json({
        status: 'fail',
        message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`
    });
}

function errorHandler(err, req, res, next) {
    console.error('Server error:', err.message);
    const isClientSqlError = err.sqlState === '45000' || err.errno === 1644;
    const statusCode = err.statusCode || (isClientSqlError ? 400 : 500);

    return res.status(statusCode).json({
        status: statusCode >= 500 ? 'error' : 'fail',
        message: err.message || 'Terjadi kesalahan internal server.'
    });
}

module.exports = {
    notFoundHandler,
    errorHandler
};
