/** Class for reading string character by character, only in forward direction.
 * It still allows substrings to be extracted from the string.
 */
class ForwardStringReader {
    private static readonly ESCAPING_CHARACTER: string = "\\";
    private static readonly ESCAPABLE_CHARACTERS: string = "()\\=<>~";
    private static readonly UNESCAPE_REGEXP: RegExp = new RegExp(`\\\\([${ForwardStringReader.ESCAPABLE_CHARACTERS}])`, "gm");

    public static unescapeString(input: string): string {
        return input.replace(ForwardStringReader.UNESCAPE_REGEXP, "$1");
    }

    private readonly stringToRead: string;
    private cursor: number;

    public constructor(stringToRead: string) {
        this.stringToRead = stringToRead;
        this.cursor = 0;
    }

    /** Retrieves the character at the cursor's current position, or null if it reached end of string. */
    public get current(): string | null {
        if (this.endOfString) {
            return null;
        }

        if (this.isCursorOnEscapingCharacter()) {
            const escaped = this.stringToRead[this.cursor + 1];
            return ForwardStringReader.ESCAPING_CHARACTER + escaped;
        }
        return this.stringToRead[this.cursor];
    }

    /** Retrieves the 0-based current position of the cursor. */
    public get currentIndex(): number {
        return this.cursor;
    }

    /** Moves the cursor forward and returns the new selected character,
     * or null if the cursor reached the end of the string.
     */
    public next(): string | null {
        if (!this.endOfString) {
            this.cursor += this.current.length;
        }
        return this.current;
    }

    public get endOfString(): boolean {
        return this.cursor >= this.stringToRead.length;
    }

    /** Returns the length of the read string. */
    public get length(): number {
        return this.stringToRead.length;
    }

    public substring(start: number, end: number): string {
        return this.stringToRead.substring(start, end);
    }

    /* Returns the number of skipped whitespace characters */
    public skipWhitespaces(): number {
        let numberOfWhitespaces = 0;

        while (this.current && this.current.match(/\s/)) {
            numberOfWhitespaces++;
            this.next();
        }

        return numberOfWhitespaces;
    }

    private isCursorOnEscapingCharacter(): boolean {
        return (this.cursor + 1 < this.stringToRead.length) &&
            (this.stringToRead[this.cursor] === "\\") &&
            (ForwardStringReader.ESCAPABLE_CHARACTERS.includes(this.stringToRead[this.cursor + 1]));
    }
}

export default ForwardStringReader;
