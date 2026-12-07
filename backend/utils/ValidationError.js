// Thrown when a user sends a value we don't accept (IALMS-2)
// Inherits from the built-in Error so it still works with try/catch,
// but the controller can tell it apart from a server error and send a 400 instead of a 500.
class ValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'ValidationError';
        this.statusCode = 400;
    }
}

module.exports = ValidationError;