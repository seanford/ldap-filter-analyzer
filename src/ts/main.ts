import ForwardStringReader from "./parsing/foward-string-reader";
import Parser from "./parsing/parser";

import INode from "./nodes/inode";

import InputElement from "./input-element";
import ParsingError from "./parsing/messages/parsing-error";
import { UrlParameter } from "./url-parameter";

// IE11 polyfills
Element.prototype.matches = Element.prototype.matches || (Element.prototype as any).msMatchesSelector;

if (typeof Element.prototype.closest === "undefined") {
    Element.prototype.closest = function closest(criteria: string): Element | null {
        let current = this;

        while (current && !current.matches(criteria)) {
            current = current.parentElement;
        }

        return current;
    };
}

if (typeof String.prototype.includes === "undefined") {
    String.prototype.includes = function (searchString: string, position?: number): boolean {
        return this.indexOf(searchString, position) >= 0;
    };
}

window.addEventListener("load", function analyzeAll(): void {
    const messagesContainerElement = document.getElementById("messages");
    const inputElement = new InputElement("input");
    const analyzeButton = document.getElementById("trigger-analyze");
    const resultElement = document.getElementById("result");

    const inputUrlParameter = new UrlParameter("input");

    let lastAnalyzedText: string | null = null;
    function analyzeInput(storeInputInUrl: boolean): void {
        const textToAnalyze: string = inputElement.text;

        if (storeInputInUrl) {
            inputUrlParameter.storeInUrl(textToAnalyze);
        }

        if (textToAnalyze === lastAnalyzedText) {
            return;
        }
        lastAnalyzedText = textToAnalyze;

        const stringReader = new ForwardStringReader(textToAnalyze);

        resultElement.innerHTML = "";
        messagesContainerElement.innerHTML = "";
        inputElement.clearHighlight();

        let rootNode: INode;
        try {
            rootNode = Parser.parseString(stringReader);
            resultElement.appendChild(rootNode.toHTML());
        } catch (e) {
            const errorMessageElement = document.createElement("div");
            errorMessageElement.className = "error-message";
            errorMessageElement.textContent = e.toString();
            messagesContainerElement.appendChild(errorMessageElement);

            const parsingError = e as ParsingError;
            inputElement.applyClassToSubstring(parsingError.position, parsingError.position + 1, "error");
        }
    }

    analyzeButton.addEventListener("click", () => {
        analyzeInput(true);
    });
    inputElement.element.addEventListener("keydown", (event: KeyboardEvent) => {
        if (event.keyCode === 13) { // enter
            event.preventDefault();
            analyzeInput(true);
        }
    });

    function highlightHoveredNode(event: MouseEvent): void {
        const hoveredNode = (event.target as HTMLElement).closest("#result .node") as HTMLElement;

        let highlightCleared = false;

        const nodes = resultElement.querySelectorAll(".node");
        for (let i = 0; i < nodes.length; i++) { // tslint:disable-line:prefer-for-of
            if (nodes[i] !== hoveredNode && nodes[i].classList.contains("hovered")) {
                highlightCleared = true;
                nodes[i].classList.remove("hovered");
            }
        }

        if (hoveredNode !== null && !hoveredNode.classList.contains("hovered")) {
            hoveredNode.classList.add("hovered");

            const startIndex = +hoveredNode.dataset.startIndex;
            const endIndex = +hoveredNode.dataset.endIndex;
            inputElement.applyClassToSubstring(startIndex, endIndex, "hovered");
        } else if (highlightCleared) {
            inputElement.clearHighlight();
        }
    }

    document.addEventListener("mousemove", highlightHoveredNode);

    const defaultInput = "&(atleastonenode=*)(|(&(input=operator*)(numberofnodes>=1))(&(node=*comparison*)(lefthandvalue=*)(righthandvalue=*)))(allnodes=valid)";
    inputElement.text = inputUrlParameter.tryReadFromUrl() ?? defaultInput;
    analyzeInput(false);
});
