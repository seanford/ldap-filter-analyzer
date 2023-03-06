import ParsingMessage from "./parsing-message";

/* Class for storing parsing errors */
class ParsingError extends ParsingMessage{
    constructor(position: number, message: string) {
        super(position, message, "error");
    }
}

export default ParsingError;
