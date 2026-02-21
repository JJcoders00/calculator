document.addEventListener('DOMContentLoaded', () => {
    const currentDisplay = document.getElementById('current');
    const historyDisplay = document.getElementById('history');
    const smartInput = document.getElementById('smart-input');
    const buttons = document.querySelectorAll('.btn');

    let currentInput = '0';
    let previousInput = '';
    let operation = null;
    let shouldResetScreen = false;

    // Map keyboard and symbols
    const symbols = {
        '*': '×',
        '/': '÷',
        '-': '−',
        '+': '+'
    };

    const updateDisplay = () => {
        if (currentInput.toString().length > 12) {
            currentDisplay.style.fontSize = '2rem';
        } else {
            currentDisplay.style.fontSize = '3rem';
        }
        currentDisplay.textContent = currentInput;
        
        if (operation != null) {
            historyDisplay.textContent = `${previousInput} ${symbols[operation] || operation} ${shouldResetScreen ? '' : currentInput}`;
        } else {
            historyDisplay.textContent = '';
        }
    };

    const handleNumber = (number) => {
        if (currentInput === '0' || shouldResetScreen) {
            currentInput = number;
            shouldResetScreen = false;
        } else {
            if (currentInput.includes('.') && number === '.') return;
            // Prevent extremely long inputs
            if(currentInput.toString().replace('.', '').length >= 15) return;
            currentInput += number;
        }
        updateDisplay();
    };

    const handleOperator = (op) => {
        if (operation !== null && !shouldResetScreen) {
            calculate();
        }
        
        // Handle standalone percentage directly on current input
        if (op === '%') {
            currentInput = (parseFloat(currentInput) / 100).toString();
            updateDisplay();
            return;
        }

        previousInput = currentInput;
        operation = op;
        shouldResetScreen = true;
        updateDisplay();
    };

    const calculate = () => {
        if (operation === null || shouldResetScreen) return;
        
        let result = 0;
        const prev = parseFloat(previousInput);
        const current = parseFloat(currentInput);

        if (isNaN(prev) || isNaN(current)) return;

        switch(operation) {
            case '+': result = prev + current; break;
            case '-': result = prev - current; break;
            case '*': result = prev * current; break;
            case '/': 
                if(current === 0) {
                    alert("Cannot divide by zero");
                    return;
                }
                result = prev / current; 
                break;
            default: return;
        }

        // Float precision fix
        currentInput = (Math.round(result * 100000000) / 100000000).toString();
        operation = null;
        previousInput = '';
        shouldResetScreen = true;
        
        // Trigger animation
        currentDisplay.classList.remove('animate-entry');
        void currentDisplay.offsetWidth; // trigger reflow
        currentDisplay.classList.add('animate-entry');
        
        updateDisplay();
    };

    const clear = () => {
        currentInput = '0';
        previousInput = '';
        operation = null;
        updateDisplay();
        smartInput.value = '';
    };

    const deleteLast = () => {
        if(shouldResetScreen) {
            currentInput = '0';
            shouldResetScreen = false;
        } else {
            currentInput = currentInput.toString().slice(0, -1);
            if(currentInput === '' || currentInput === '-') {
                currentInput = '0';
            }
        }
        updateDisplay();
    };

    // Smart English parsing AI-like feature
    const parseSmartExpression = (expr) => {
        if (!expr.trim()) return;

        let parsedExpr = expr.toLowerCase();

        // Replacements for natural language
        parsedExpr = parsedExpr.replace(/plus/g, '+');
        parsedExpr = parsedExpr.replace(/minus/g, '-');
        parsedExpr = parsedExpr.replace(/times|multiplied by/g, '*');
        parsedExpr = parsedExpr.replace(/divided by|over/g, '/');
        
        // Handling percentage naturally like "20% of 50" -> "((20/100)*50)"
        parsedExpr = parsedExpr.replace(/([0-9.]+)%\s*(?:of)?\s*([0-9.]+)/g, '(($1/100)*$2)');
        parsedExpr = parsedExpr.replace(/([0-9.]+)%/g, '($1/100)');

        // Evaluate using a safe Function call with only numbers and basic operators
        const safeExpr = parsedExpr.replace(/[^0-9+\-*/(). ]/g, '');

        try {
            if(!safeExpr) return;
            
            const fn = new Function('return ' + safeExpr);
            let result = fn();
            
            if(isFinite(result)){
                currentInput = (Math.round(result * 100000000) / 100000000).toString();
                operation = null;
                previousInput = '';
                shouldResetScreen = true;
                historyDisplay.textContent = expr + ' =';
                
                currentDisplay.classList.remove('animate-entry');
                void currentDisplay.offsetWidth;
                currentDisplay.classList.add('animate-entry');
                
                if (currentInput.toString().length > 12) {
                    currentDisplay.style.fontSize = '2rem';
                } else {
                    currentDisplay.style.fontSize = '3rem';
                }
                currentDisplay.textContent = currentInput;
            }
        } catch (e) {
            console.log("Invalid smart expression", e);
        }
    };

    // Event Listeners for Buttons
    buttons.forEach(button => {
        button.addEventListener('click', () => {
            if (button.classList.contains('number')) {
                handleNumber(button.dataset.value);
            } else if (button.classList.contains('operator')) {
                handleOperator(button.dataset.value);
            } else if (button.dataset.action === 'calculate') {
                calculate();
            } else if (button.dataset.action === 'clear') {
                clear();
            } else if (button.dataset.action === 'delete') {
                deleteLast();
            }
        });
    });

    // Event Listener for Smart Input
    smartInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            parseSmartExpression(smartInput.value);
        }
    });

    // Global Keyboard support
    document.addEventListener('keydown', (e) => {
        if(document.activeElement === smartInput) return;

        if (e.key >= '0' && e.key <= '9' || e.key === '.') {
            handleNumber(e.key);
        } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/' || e.key === '%') {
            handleOperator(e.key);
        } else if (e.key === 'Enter' || e.key === '=') {
            e.preventDefault();
            calculate();
        } else if (e.key === 'Backspace') {
            deleteLast();
        } else if (e.key === 'Escape') {
            clear();
        }
    });
});
