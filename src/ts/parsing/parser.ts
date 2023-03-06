import ForwardStringReader from "./foward-string-reader";
import ParsingError from "./messages/parsing-error";

import AggregationNode from "../nodes/aggregation-node";
import { ComparisonNode, EComparison } from "../nodes/comparison-node";
import INode from "../nodes/inode";
import ParsingMessage from "./messages/parsing-message";
import ParsingWarning from "./messages/parsing-warning";

type ParsingResult<T extends INode = INode> = {
    node: T | null;
    messages: ParsingMessage[];
};

class Parser {
    public static parseString(input: ForwardStringReader): ParsingResult {
        try {
            const parsingResult = Parser.parseNode(input);

            if (!input.endOfString) {
                throw new ParsingError(input.currentIndex, "Invalid character");
            }

            return parsingResult;
        } catch (error: unknown) {
            if (error instanceof ParsingMessage) {
                return {
                    node: null,
                    messages: [error],
                };
            }
            return {
                node: null,
                messages: [new ParsingError(0, "" + error)],
            };
        }
    }

    /** Leaves the cursor after the last ')' */
    private static parseNode(input: ForwardStringReader): ParsingResult {
        let nbClosingParenthesisExpected = 0;

        input.skipWhitespaces();
        while (input.current === "(") {
            nbClosingParenthesisExpected++;
            input.next();
            input.skipWhitespaces();
        }

        if (input.current === ")") {
            throw new ParsingError(input.currentIndex, "Invalid empty node");
        }

        const parsingResult = Parser.parseNodeInner(input);

        if (!input.endOfString && input.current !== ")") {
            throw new ParsingError(input.currentIndex, "Invalid character");
        }

        while (input.current === ")" && nbClosingParenthesisExpected > 0) {
            nbClosingParenthesisExpected--;

            input.next();
            input.skipWhitespaces();
        }

        if (nbClosingParenthesisExpected > 0) {
            throw new ParsingError(input.currentIndex, "Missing closing parenthesis");
        }

        return parsingResult;
    }

    private static parseNodeInner(input: ForwardStringReader): ParsingResult {
        input.skipWhitespaces();

        if (AggregationNode.isAggregationCharacter(input.current)) {
            return Parser.parseNodeInnerAggregation(input);
        } else {
            return Parser.parseNodeInnerComparison(input);
        }
    }

    private static parseNodeInnerAggregation(input: ForwardStringReader): ParsingResult<AggregationNode> {
        const partialNode = new AggregationNode(input.current);
        const messages: ParsingMessage[] = [];

        partialNode.startIndex = input.currentIndex;

        input.next();
        input.skipWhitespaces();
        while (input.current === "(") {
            const subNodeParsingResult = Parser.parseNode(input);
            messages.push(...subNodeParsingResult.messages);
            partialNode.children.push(subNodeParsingResult.node);
            input.skipWhitespaces();
        }

        partialNode.endIndex = input.currentIndex;

        try {
            partialNode.testValidity();
        } catch (error: unknown) {
            if (error instanceof ParsingWarning) {
                messages.push(error);
            } else {
                throw error;
            }
        }

        return {
            node: partialNode,
            messages,
        };
    }

    private static parseNodeInnerComparison(input: ForwardStringReader): ParsingResult<ComparisonNode> {
        const startIndex = input.currentIndex;

        let comparison: EComparison = null;

        const leftStartIndex = input.currentIndex;
        let leftEndIndex = null;

        let rightStartIndex = null;
        let rightEndIndex = null;
        while (!input.endOfString && input.current !== ")") {
            let needToReadNextCharacter = true;

            if (leftEndIndex === null && ComparisonNode.isComparisonCharacter(input.current)) {
                leftEndIndex = input.currentIndex;

                if (leftEndIndex === startIndex) {
                    throw new ParsingError(input.currentIndex, "Missing left term of comparison");
                }

                if (input.current === "=") {
                    comparison = EComparison.EQUALS;
                } else if (input.current === "<") {
                    if (input.next() === "=") {
                        comparison = EComparison.LOWER_OR_EQUAL_THAN;
                    } else {
                        comparison = EComparison.LOWER_THAN;
                        needToReadNextCharacter = false; // next character already read
                    }
                } else if (input.current === ">") {
                    if (input.next() === "=") {
                        comparison = EComparison.GREATER_OR_EQUAL_THAN;
                    } else {
                        comparison = EComparison.GREATER_THAN;
                        needToReadNextCharacter = false; // next character already read
                    }
                } else if (input.current === "~") {
                    if (input.next() !== "=") {
                        throw new ParsingError(input.currentIndex, "Expected '=' character");
                    }
                    comparison = EComparison.PROXIMITY;
                }

                if (needToReadNextCharacter) {
                    rightStartIndex = input.currentIndex + 1;
                } else {
                    rightStartIndex = input.currentIndex;
                }
            }

            if (needToReadNextCharacter) {
                input.next();
            }
        }

        if (comparison === null) {
            throw new ParsingError(input.currentIndex, "Expected comparison operator '=', '<=', '>=' or '~='");
        }

        rightEndIndex = input.currentIndex;

        const lefthand = input.substring(leftStartIndex, leftEndIndex);
        const righthand = input.substring(rightStartIndex, rightEndIndex);

        const node = new ComparisonNode(lefthand, righthand, comparison);
        node.startIndex = startIndex;
        node.endIndex = input.currentIndex;

        if (node.comparison !== EComparison.IS_EMPTY && rightEndIndex === rightStartIndex) {
            throw new ParsingError(input.currentIndex, "Missing right term of comparison");
        }

        return { node, messages: [] };
    }
}

export default Parser;
