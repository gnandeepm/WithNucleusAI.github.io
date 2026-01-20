"use client";

import { useEffect } from "react";

export default function Typewriter() {
    useEffect(() => {
        let timeoutId: NodeJS.Timeout;

        const phrases = [
            "The answer, my friend, is blowin' in the wind. <br><br> -Bob Dylan",
            "Intelligence isn’t compressed memory, it’s the ability to find those answers in the wind.",
            "The fathers and the prodigies of AI have united, to help AI reach singularity.",
            //"Perceptive, Creative, Efficient and Self-Evolving Intelligence.",
            "NUCLEUS AI",
            "NUCLEUS."
        ];

        const prefix = [0, 0, 0, 0, 0, 0];

        // Using simple object lookup instead of sparse array to match legacy logic intent
        const commaOverrides: Record<number, Record<number, number>> = {
            0: {
                10: 0,
            },
        };

        const fullstopOverrides: Record<number, Record<number, number>> = {
            5: {
                7: 750,
            }
        };

        function isStringWithPause(str: string) {
            const firstCommaIndex = str.indexOf(',');
            const firstFullstopIndex = str.indexOf('.');
            const isValidComma = firstCommaIndex === -1 ? false : firstCommaIndex === str.length - 1 ? false : true;
            const isValidFullStop = firstFullstopIndex === -1 ? false : firstFullstopIndex === str.length - 1 ? false : true;
            return isValidComma || isValidFullStop;
        }

        const phrasesWithPause = phrases.map((str) => isStringWithPause(str));

        const typingSpeed = 30;
        let deletingSpeed = 10;
        const delayAfterTyping = 3500;
        const delayAfterDeleting = 1500;
        const defaultDelayAfterComma = 1500;
        const defaultDelayAfterFullStop = 1500;

        let currentPhraseIndex = 0;
        let letterIndex = 0;
        let isTyping = true;

        // DOM Elements
        const textElement = document.getElementById('text');
        const cursorElement = document.querySelector('.cursor') as HTMLElement;
        const emailElement = document.getElementById('email');
        const captionElement = document.getElementById('caption');

        if (!textElement || !cursorElement || !emailElement || !captionElement) {
            return;
        }

        // Reset styles on mount
        textElement.innerHTML = "";
        textElement.style.fontSize = "";

        emailElement.style.opacity = "";
        emailElement.classList.remove('dropDownAnimation');
        emailElement.style.animationDelay = "";

        captionElement.style.opacity = "";
        captionElement.classList.remove('fadeInAnimation');
        captionElement.style.animationDelay = "";

        // Cursor is managed by CSS animation usually, but legacy script has commented out opacity code.
        // Keeping as is.

        function sleep(ms: number) {
            return new Promise(resolve => {
                timeoutId = setTimeout(resolve, ms);
            });
        }

        async function typeWriter() {
            // Re-check elements inside async loop in case unmounted (though cleanup handles timeout)
            const textEl = document.getElementById('text');
            if (!textEl) return;

            const currentPhrase = phrases[currentPhraseIndex];

            if (currentPhraseIndex === phrases.length - 2) deletingSpeed = 65;

            if (isTyping) {
                if (currentPhraseIndex === phrases.length - 2) {
                    textEl.style.fontSize = '4rem';
                }

                let charToAdd = currentPhrase.charAt(letterIndex);
                letterIndex++;

                if (charToAdd === '<') {
                    while (currentPhrase.charAt(letterIndex) !== '>') {
                        charToAdd += currentPhrase.charAt(letterIndex);
                        letterIndex++;
                    }
                    charToAdd += '>';
                    letterIndex++;
                }

                textEl.innerHTML += charToAdd;

                if (letterIndex < currentPhrase.length) {
                    if (phrasesWithPause[currentPhraseIndex]) {
                        if (currentPhrase.charAt(letterIndex) === ',') {
                            textEl.innerHTML += ',';
                            let delay = commaOverrides[currentPhraseIndex]?.[letterIndex] ?? defaultDelayAfterComma;
                            await sleep(delay);
                            letterIndex++;
                        } else if (currentPhrase.charAt(letterIndex) === '.') {
                            textEl.innerHTML += '.';
                            let delay = fullstopOverrides[currentPhraseIndex]?.[letterIndex] ?? defaultDelayAfterFullStop;
                            await sleep(delay);
                            letterIndex++;
                        }
                    }
                    timeoutId = setTimeout(typeWriter, typingSpeed);
                } else {
                    if (currentPhraseIndex === phrases.length - 1) {
                        // Done
                        if (captionElement) {
                            captionElement.style.animationDelay = '1s';
                            captionElement.classList.add('fadeInAnimation');
                        }
                        if (emailElement) {
                            emailElement.style.animationDelay = '2s';
                            emailElement.classList.add('dropDownAnimation');
                        }
                    } else {
                        isTyping = false;
                        timeoutId = setTimeout(typeWriter, delayAfterTyping);
                    }
                }
            } else {
                // Deleting
                if (letterIndex > prefix[currentPhraseIndex]) {
                    if (currentPhrase.charAt(letterIndex - 1) === '>') {
                        while (letterIndex > 0 && currentPhrase.charAt(letterIndex - 1) !== '<') {
                            letterIndex--;
                        }
                        letterIndex--;
                    }
                    // Use raw DOM innerHTML substring as per legacy
                    textEl.innerHTML = currentPhrase.substring(0, letterIndex - 1);
                    letterIndex--;
                    timeoutId = setTimeout(typeWriter, deletingSpeed);
                } else {
                    isTyping = true;
                    currentPhraseIndex = (currentPhraseIndex + 1) % phrases.length;
                    timeoutId = setTimeout(typeWriter, delayAfterDeleting);
                }
            }
        }

        typeWriter();

        return () => {
            clearTimeout(timeoutId);
        };
    }, []);

    return (
        <>
            <div id="typing">
                <span id="text"></span>
                <span className="cursor"></span>
            </div>
            <div>
                <span id="caption">General Intelligence</span>
            </div>
            <div id="email">contact@withnucleus.ai</div>
        </>
    );
}
