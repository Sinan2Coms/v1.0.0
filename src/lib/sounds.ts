
'use client';

// A simple utility to manage playing sound effects.

// A debouncer to prevent sounds from playing too frequently (e.g., rapid messages)
const soundDebounce: { [key: string]: boolean } = {};

function playSound(src: string, debounceMs = 300) {
    if (typeof window === 'undefined') return;

    // For login sound, we don't want to debounce
    if (src !== '/sounds/login.mp3') {
        if (soundDebounce[src]) return;
        soundDebounce[src] = true;
        setTimeout(() => {
            delete soundDebounce[src];
        }, debounceMs);
    }
    
    try {
        const audio = new Audio(src);
        audio.volume = 0.5; // Let's not blast the user's ears
        audio.play().catch(error => {
            // Autoplay was prevented, which is common. User needs to interact with the page first.
            // We can safely ignore this error as it's a browser policy.
            // console.warn(`Could not play sound "${src}":`, error.message);
        });
    } catch (error) {
        console.error("Error playing sound:", error);
    }
}


export function playLoginSound() {
    playSound('/sounds/login.mp3');
}

export function playMessageReceivedSound() {
    playSound('/sounds/message.mp3');
}

export function playJoinVoiceSound() {
    playSound('/sounds/join.mp3', 0);
}

export function playLeaveVoiceSound() {
    playSound('/sounds/leave.mp3', 0);
}
