import * as fs from "fs";
import * as path from "path";
import { Bot } from "grammy";
import { saveMemory } from "../../core/memory.js";

interface Question {
    id: string;
    question: string;
    options: string[];
    answer: string;
    explanation: string;
    category: string;
    topic: string;
    difficulty: string;
    filePath: string;
}

interface QuizState {
    currentQuestion: Question | null;
    answered: boolean;
    score: number;
    attempts: number;
    lastQuestionTime: number;
}

// Global state for the quiz
let quizState: QuizState = {
    currentQuestion: null,
    answered: false,
    score: 0,
    attempts: 0,
    lastQuestionTime: 0,
};

/**
 * Parse a question file from Obsidian vault
 */
function parseQuestion(content: string, filePath: string): Question | null {
    const lines = content.split("\n");
    
    // Extract frontmatter
    let frontmatter: any = {};
    let questionText = "";
    let options: string[] = [];
    let answer = "";
    let explanation = "";
    let inOptions = false;
    let inExplanation = false;
    
    let frontmatterEnd = -1;
    
    // Check for frontmatter
    if (lines[0]?.trim() === "---") {
        let frontmatterLines: string[] = [];
        for (let i = 1; i < lines.length; i++) {
            if (lines[i].trim() === "---") {
                frontmatterEnd = i;
                break;
            }
            frontmatterLines.push(lines[i]);
        }
        
        // Parse YAML frontmatter
        for (const line of frontmatterLines) {
            const match = line.match(/^(\w+):\s*(.+)$/);
            if (match) {
                frontmatter[match[1].trim()] = match[2].trim();
            }
        }
    }
    
    // Parse the question content
    for (let i = frontmatterEnd + 1; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (line.startsWith("# Question:")) {
            questionText = line.replace("# Question:", "").trim();
        } else if (line.startsWith("**Options:**")) {
            inOptions = true;
            inExplanation = false;
        } else if (line.startsWith("**Answer:**")) {
            inOptions = false;
            const match = line.match(/\*\*Answer:\*\*\s*(.+)/);
            if (match) {
                answer = match[1].trim();
            }
        } else if (line.startsWith("**Explanation:**")) {
            inExplanation = true;
            inOptions = false;
        } else if (inOptions && line.match(/^[A-D]\./)) {
            options.push(line);
        } else if (inExplanation && !line.startsWith("**")) {
            explanation += line + " ";
        }
    }
    
    if (!questionText || options.length === 0 || !answer) {
        return null;
    }
    
    return {
        id: path.basename(filePath, ".md"),
        question: questionText,
        options: options,
        answer: answer,
        explanation: explanation.trim(),
        category: frontmatter.category || "general",
        topic: frontmatter.topic || "general",
        difficulty: frontmatter.difficulty || "medium",
        filePath: filePath,
    };
}

/**
 * Get all questions from Obsidian vault
 */
export function getAllQuestions(): Question[] {
    const questionPaths = [
        "/home/skynetmtrix/Obsidian Vault/Study Questions",
        "/home/skynetmtrix/Obsidian Vault/Study Questions/Networking",
        "/home/skynetmtrix/Obsidian Vault/Study Questions/Security",
        "/home/skynetmtrix/Obsidian Vault/Study Questions/Cybersecurity",
    ];
    
    const questions: Question[] = [];
    
    for (const vaultPath of questionPaths) {
        if (!fs.existsSync(vaultPath)) continue;
        
        console.log(`📚 Scanning: ${vaultPath}`);
        const files = fs.readdirSync(vaultPath);
        
        for (const file of files) {
            if (!file.endsWith(".md")) continue;
            
            const fullPath = path.join(vaultPath, file);
            const content = fs.readFileSync(fullPath, "utf-8");
            const question = parseQuestion(content, fullPath);
            
            if (question) {
                questions.push(question);
                console.log(`  ✅ Found question: ${question.question.substring(0, 50)}...`);
            }
        }
    }
    
    console.log(`📊 Total questions found: ${questions.length}`);
    return questions;
}

/**
 * Get a random question
 */
function getRandomQuestion(questions: Question[]): Question | null {
    if (questions.length === 0) return null;
    const randomIndex = Math.floor(Math.random() * questions.length);
    return questions[randomIndex];
}

/**
 * Format a question for Telegram
 */
function formatQuestion(question: Question): string {
    let message = `📚 **${question.category.toUpperCase()} - ${question.topic}**\n\n`;
    message += `**Question:** ${question.question}\n\n`;
    message += `**Options:**\n`;
    for (const option of question.options) {
        message += `${option}\n`;
    }
    message += `\n🤔 *Reply with A, B, C, or D to answer!*\n`;
    message += `⏰ *You have 60 seconds to answer.*`;
    return message;
}

/**
 * Check if answer is correct
 */
function checkAnswer(question: Question, userAnswer: string): boolean {
    const answerMap: { [key: string]: string } = {
        'A': 'A',
        'B': 'B', 
        'C': 'C',
        'D': 'D',
        'a': 'A',
        'b': 'B',
        'c': 'C',
        'd': 'D',
    };
    
    const normalizedUserAnswer = answerMap[userAnswer.trim()] || userAnswer.trim();
    const normalizedCorrect = question.answer.trim();
    
    return normalizedUserAnswer === normalizedCorrect || 
           normalizedUserAnswer === normalizedCorrect.charAt(0);
}

/**
 * Send a new question
 */
export async function sendQuestion(bot: Bot, chatId: number) {
    console.log("📚 Sending study question...");
    
    const questions = getAllQuestions();
    if (questions.length === 0) {
        await bot.api.sendMessage(chatId, 
            "📚 No questions found! Please add questions to your Obsidian vault.\n\n" +
            "**Format:**\n" +
            "```markdown\n" +
            "---\n" +
            "category: networking\n" +
            "topic: OSI Model\n" +
            "difficulty: medium\n" +
            "---\n" +
            "# Question: What is the OSI model?\n\n" +
            "**Options:**\n" +
            "A. Physical Layer\n" +
            "B. Data Link Layer\n" +
            "C. Network Layer\n" +
            "D. Transport Layer\n\n" +
            "**Answer:** C\n\n" +
            "**Explanation:** The Network Layer handles routing.\n" +
            "```"
        );
        return;
    }
    
    const question = getRandomQuestion(questions);
    if (!question) {
        await bot.api.sendMessage(chatId, "❌ No questions available.");
        return;
    }
    
    quizState.currentQuestion = question;
    quizState.answered = false;
    quizState.lastQuestionTime = Date.now();
    
    const formatted = formatQuestion(question);
    await bot.api.sendMessage(chatId, formatted);
    
    // Save to memory
    await saveMemory(`📚 Study question asked: ${question.question.substring(0, 100)}... (${question.category}/${question.topic})`);
}

/**
 * Handle the user's answer
 */
export async function handleAnswer(bot: Bot, chatId: number, userAnswer: string) {
    console.log(`📝 Handling answer: ${userAnswer}`);
    
    if (!quizState.currentQuestion) {
        await bot.api.sendMessage(chatId, "❌ No active question. Type /study to get a new question!");
        return;
    }
    
    if (quizState.answered) {
        await bot.api.sendMessage(chatId, "⏰ You already answered this question! Type /study for a new one.");
        return;
    }
    
    // Check if it's a valid option
    const validOptions = ['A', 'B', 'C', 'D', 'a', 'b', 'c', 'd'];
    if (!validOptions.includes(userAnswer.trim())) {
        await bot.api.sendMessage(chatId, "❌ Please reply with A, B, C, or D.");
        return;
    }
    
    const question = quizState.currentQuestion;
    const isCorrect = checkAnswer(question, userAnswer);
    
    quizState.answered = true;
    quizState.attempts++;
    if (isCorrect) {
        quizState.score++;
    }
    
    let response = `📊 **Result**\n\n`;
    response += isCorrect ? "✅ **Correct!** 🎉" : "❌ **Incorrect**";
    response += `\n\n**Your answer:** ${userAnswer.toUpperCase()}`;
    response += `\n**Correct answer:** ${question.answer}`;
    response += `\n\n**Explanation:** ${question.explanation}`;
    response += `\n\n📈 **Score:** ${quizState.score}/${quizState.attempts} (${Math.round(quizState.score/quizState.attempts * 100)}%)`;
    
    await bot.api.sendMessage(chatId, response);
    
    // Save result to memory
    await saveMemory(`${isCorrect ? '✅' : '❌'} Study answer: ${question.question.substring(0, 100)}... (${isCorrect ? 'Correct!' : 'Incorrect'})`);
}

/**
 * Get study statistics
 */
export async function getStudyStats(): Promise<string> {
    const total = quizState.attempts;
    const correct = quizState.score;
    const percentage = total > 0 ? Math.round(correct/total * 100) : 0;
    
    let message = "📊 **Study Statistics**\n\n";
    message += `📝 Total questions answered: ${total}\n`;
    message += `✅ Correct: ${correct}\n`;
    message += `❌ Incorrect: ${total - correct}\n`;
    message += `📈 Success rate: ${percentage}%\n`;
    
    if (total > 0) {
        const performance = percentage >= 80 ? "🌟 Excellent!" :
                           percentage >= 60 ? "👍 Good progress!" :
                           percentage >= 40 ? "📖 Keep studying!" :
                           "💪 Need more practice!";
        message += `\n**${performance}**`;
    }
    
    return message;
}
