import { Quiz, QuizAttempt } from "../models/Quiz.model.js";
import axios from "axios";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1";

// Fallback questions when AI is unavailable
const generateFallbackQuestions = (techStack, difficulty, count) => {
  const questionBank = {
    React: {
      Beginner: [
        {
          question: "What is React?",
          options: ["A JavaScript library for building UIs", "A database", "A CSS framework", "A backend framework"],
          correctAnswer: 0,
          explanation: "React is a JavaScript library developed by Facebook for building user interfaces, particularly single-page applications.",
          points: 1
        },
        {
          question: "What is JSX?",
          options: ["JavaScript XML", "Java Syntax Extension", "JSON Extension", "JavaScript Express"],
          correctAnswer: 0,
          explanation: "JSX stands for JavaScript XML. It allows us to write HTML-like code in JavaScript.",
          points: 1
        },
        {
          question: "Which hook is used to manage state in functional components?",
          options: ["useState", "useEffect", "useContext", "useReducer"],
          correctAnswer: 0,
          explanation: "useState is the primary hook for adding state to functional components.",
          points: 1
        },
        {
          question: "What is a component in React?",
          options: ["Reusable piece of UI", "A database table", "A CSS class", "A JavaScript function only"],
          correctAnswer: 0,
          explanation: "Components are independent, reusable pieces of code that return React elements to be rendered.",
          points: 1
        },
        {
          question: "How do you pass data to a child component?",
          options: ["Using props", "Using state", "Using context", "Using refs"],
          correctAnswer: 0,
          explanation: "Props (properties) are used to pass data from parent to child components.",
          points: 1
        }
      ],
      Intermediate: [
        {
          question: "What is the purpose of useEffect hook?",
          options: ["Handle side effects", "Manage state", "Create refs", "Handle errors"],
          correctAnswer: 0,
          explanation: "useEffect is used for side effects like data fetching, subscriptions, or DOM manipulation.",
          points: 1
        },
        {
          question: "What is React Context API used for?",
          options: ["Global state management", "Routing", "Styling", "Testing"],
          correctAnswer: 0,
          explanation: "Context API provides a way to pass data through the component tree without passing props manually at every level.",
          points: 1
        },
        {
          question: "What is the Virtual DOM?",
          options: ["In-memory representation of real DOM", "A browser API", "A CSS property", "A database"],
          correctAnswer: 0,
          explanation: "Virtual DOM is a lightweight copy of the actual DOM that React uses for efficient updates.",
          points: 1
        },
        {
          question: "What is prop drilling?",
          options: ["Passing props through multiple levels", "Creating new props", "Deleting props", "Validating props"],
          correctAnswer: 0,
          explanation: "Prop drilling refers to passing props through intermediate components that don't need them.",
          points: 1
        },
        {
          question: "What is the purpose of React.memo()?",
          options: ["Optimize performance by memoizing components", "Create memos", "Handle memory", "Store data"],
          correctAnswer: 0,
          explanation: "React.memo() prevents unnecessary re-renders by memoizing the component output.",
          points: 1
        }
      ],
      Advanced: [
        {
          question: "What is React Fiber?",
          options: ["React's reconciliation algorithm", "A UI library", "A state manager", "A router"],
          correctAnswer: 0,
          explanation: "Fiber is React's new reconciliation algorithm that enables incremental rendering.",
          points: 1
        },
        {
          question: "What is the purpose of useCallback?",
          options: ["Memoize functions", "Handle callbacks", "Create events", "Manage state"],
          correctAnswer: 0,
          explanation: "useCallback returns a memoized version of a callback function to optimize performance.",
          points: 1
        },
        {
          question: "What is code splitting in React?",
          options: ["Dividing code into smaller bundles", "Splitting components", "Breaking CSS", "Dividing state"],
          correctAnswer: 0,
          explanation: "Code splitting allows you to split your code into smaller bundles which can be loaded on demand.",
          points: 1
        },
        {
          question: "What is the purpose of useReducer?",
          options: ["Complex state management", "Reduce arrays", "Minimize code", "Handle errors"],
          correctAnswer: 0,
          explanation: "useReducer is used for managing complex state logic with multiple sub-values.",
          points: 1
        },
        {
          question: "What is Server-Side Rendering (SSR) in React?",
          options: ["Rendering on server before client", "Rendering on client only", "Database rendering", "Style rendering"],
          correctAnswer: 0,
          explanation: "SSR renders React components on the server and sends HTML to the client for better SEO and performance.",
          points: 1
        }
      ]
    },
    JavaScript: {
      Beginner: [
        {
          question: "What is JavaScript?",
          options: ["A programming language", "A markup language", "A database", "An operating system"],
          correctAnswer: 0,
          explanation: "JavaScript is a high-level, interpreted programming language used for web development.",
          points: 1
        },
        {
          question: "Which keyword is used to declare a variable in ES6?",
          options: ["let and const", "var only", "variable", "declare"],
          correctAnswer: 0,
          explanation: "ES6 introduced 'let' and 'const' for block-scoped variable declarations.",
          points: 1
        },
        {
          question: "What is the difference between == and ===?",
          options: ["=== checks type and value, == only value", "They are the same", "=== is faster", "== checks type"],
          correctAnswer: 0,
          explanation: "=== (strict equality) checks both value and type, while == (loose equality) only checks value.",
          points: 1
        },
        {
          question: "What is a function in JavaScript?",
          options: ["A reusable block of code", "A variable", "A loop", "An operator"],
          correctAnswer: 0,
          explanation: "A function is a block of code designed to perform a particular task and can be reused.",
          points: 1
        },
        {
          question: "What is an array?",
          options: ["Collection of elements", "A single value", "A function", "A loop"],
          correctAnswer: 0,
          explanation: "An array is a data structure that stores multiple values in a single variable.",
          points: 1
        }
      ],
      Intermediate: [
        {
          question: "What is a closure in JavaScript?",
          options: ["Function with access to outer scope", "A loop", "An object", "A class"],
          correctAnswer: 0,
          explanation: "A closure is a function that has access to variables in its outer (enclosing) scope.",
          points: 1
        },
        {
          question: "What is the purpose of 'this' keyword?",
          options: ["Refers to the current object", "Creates a variable", "Loops through arrays", "Declares a function"],
          correctAnswer: 0,
          explanation: "'this' refers to the object that is executing the current function.",
          points: 1
        },
        {
          question: "What is a Promise?",
          options: ["Object representing async operation", "A loop", "A variable type", "A function"],
          correctAnswer: 0,
          explanation: "A Promise is an object representing the eventual completion or failure of an asynchronous operation.",
          points: 1
        },
        {
          question: "What is async/await?",
          options: ["Syntax for handling Promises", "A loop type", "A variable declaration", "An operator"],
          correctAnswer: 0,
          explanation: "async/await is syntactic sugar for working with Promises, making asynchronous code look synchronous.",
          points: 1
        },
        {
          question: "What is event delegation?",
          options: ["Handling events at parent level", "Creating events", "Preventing events", "Deleting events"],
          correctAnswer: 0,
          explanation: "Event delegation allows handling events at a parent element rather than individual children.",
          points: 1
        }
      ],
      Advanced: [
        {
          question: "What is the event loop?",
          options: ["Mechanism for handling async operations", "A type of loop", "An event handler", "A callback"],
          correctAnswer: 0,
          explanation: "The event loop is JavaScript's mechanism for handling asynchronous operations and callbacks.",
          points: 1
        },
        {
          question: "What is prototypal inheritance?",
          options: ["Objects inherit from other objects", "Classes inherit from classes", "Functions inherit from functions", "Variables inherit from variables"],
          correctAnswer: 0,
          explanation: "In JavaScript, objects can inherit properties and methods from other objects through the prototype chain.",
          points: 1
        },
        {
          question: "What is a generator function?",
          options: ["Function that can pause and resume", "Function that creates objects", "Function that loops", "Function that generates random numbers"],
          correctAnswer: 0,
          explanation: "Generator functions can pause execution and resume later, returning multiple values over time.",
          points: 1
        },
        {
          question: "What is the purpose of WeakMap?",
          options: ["Store key-value pairs with weak references", "Create weak objects", "Store strings", "Handle errors"],
          correctAnswer: 0,
          explanation: "WeakMap allows garbage collection of keys, preventing memory leaks.",
          points: 1
        },
        {
          question: "What is tail call optimization?",
          options: ["Optimizing recursive calls", "Optimizing loops", "Optimizing arrays", "Optimizing strings"],
          correctAnswer: 0,
          explanation: "Tail call optimization reuses stack frames for recursive calls in tail position.",
          points: 1
        }
      ]
    },
    Python: {
      Beginner: [
        {
          question: "What is Python?",
          options: ["High-level programming language", "A database", "A web browser", "An operating system"],
          correctAnswer: 0,
          explanation: "Python is a high-level, interpreted programming language known for its simplicity and readability.",
          points: 1
        },
        {
          question: "How do you print something in Python?",
          options: ["print()", "console.log()", "echo", "write()"],
          correctAnswer: 0,
          explanation: "The print() function is used to output text or variables in Python.",
          points: 1
        },
        {
          question: "What is a list in Python?",
          options: ["Ordered collection of items", "A function", "A loop", "A variable type"],
          correctAnswer: 0,
          explanation: "A list is an ordered, mutable collection that can store items of different types.",
          points: 1
        },
        {
          question: "What is indentation used for in Python?",
          options: ["Define code blocks", "Make code pretty", "Create variables", "End statements"],
          correctAnswer: 0,
          explanation: "Python uses indentation to define code blocks instead of braces or keywords.",
          points: 1
        },
        {
          question: "What is a dictionary in Python?",
          options: ["Key-value pairs collection", "An array", "A string", "A number"],
          correctAnswer: 0,
          explanation: "A dictionary is an unordered collection of key-value pairs.",
          points: 1
        }
      ],
      Intermediate: [
        {
          question: "What is a decorator in Python?",
          options: ["Function that modifies another function", "A variable", "A loop", "A class"],
          correctAnswer: 0,
          explanation: "Decorators are a way to modify or enhance functions without changing their code.",
          points: 1
        },
        {
          question: "What is list comprehension?",
          options: ["Concise way to create lists", "A loop", "A function", "A class"],
          correctAnswer: 0,
          explanation: "List comprehension provides a compact syntax for creating lists from existing iterables.",
          points: 1
        },
        {
          question: "What is the difference between list and tuple?",
          options: ["Lists are mutable, tuples are immutable", "They are the same", "Tuples are faster", "Lists are immutable"],
          correctAnswer: 0,
          explanation: "Lists can be modified after creation, while tuples cannot be changed once created.",
          points: 1
        },
        {
          question: "What is *args and **kwargs?",
          options: ["Variable-length arguments", "Variable names", "Function names", "Loop syntax"],
          correctAnswer: 0,
          explanation: "*args allows passing variable number of positional arguments, **kwargs for keyword arguments.",
          points: 1
        },
        {
          question: "What is a lambda function?",
          options: ["Anonymous function", "A class", "A module", "A variable"],
          correctAnswer: 0,
          explanation: "Lambda functions are small anonymous functions defined with the lambda keyword.",
          points: 1
        }
      ],
      Advanced: [
        {
          question: "What is the GIL in Python?",
          options: ["Global Interpreter Lock", "General Input Library", "Global Import List", "General Interface Layer"],
          correctAnswer: 0,
          explanation: "The GIL is a mutex that protects access to Python objects, preventing multiple threads from executing Python bytecodes simultaneously.",
          points: 1
        },
        {
          question: "What is a metaclass?",
          options: ["Class of a class", "A super class", "A module", "A function"],
          correctAnswer: 0,
          explanation: "A metaclass is a class whose instances are classes, used to control class creation.",
          points: 1
        },
        {
          question: "What is the purpose of __init__ and __new__?",
          options: ["__new__ creates instance, __init__ initializes it", "They do the same thing", "__init__ creates, __new__ initializes", "They are decorators"],
          correctAnswer: 0,
          explanation: "__new__ is called to create a new instance, __init__ is called to initialize it.",
          points: 1
        },
        {
          question: "What is a generator?",
          options: ["Function that yields values lazily", "A class", "A module", "A decorator"],
          correctAnswer: 0,
          explanation: "Generators are functions that can pause and resume, yielding values one at a time.",
          points: 1
        },
        {
          question: "What is asyncio used for?",
          options: ["Asynchronous I/O operations", "Synchronous operations", "File handling", "String operations"],
          correctAnswer: 0,
          explanation: "asyncio is a library for writing concurrent code using async/await syntax.",
          points: 1
        }
      ]
    }
  };

  // Default fallback if tech stack not found
  const defaultQuestions = [
    {
      question: `What is ${techStack} primarily used for?`,
      options: ["Software development", "Hardware design", "Database management", "Network configuration"],
      correctAnswer: 0,
      explanation: `${techStack} is a popular technology in software development.`,
      points: 1
    },
    {
      question: `Which of the following is a key concept in ${techStack}?`,
      options: ["Best practices and patterns", "Physical components", "Network cables", "Power supplies"],
      correctAnswer: 0,
      explanation: `Understanding best practices is crucial when working with ${techStack}.`,
      points: 1
    },
    {
      question: `What skill level is recommended to start learning ${techStack}?`,
      options: ["Beginner to Intermediate", "Expert only", "No programming knowledge needed", "Hardware engineer"],
      correctAnswer: 0,
      explanation: `${techStack} can be learned by developers with basic to intermediate programming skills.`,
      points: 1
    }
  ];

  const questions = questionBank[techStack]?.[difficulty] || defaultQuestions;
  return questions.slice(0, Math.min(count, questions.length));
};

// @desc    Get user's quiz history with attempts
// @route   GET /api/quiz/history
// @access  Private
export const getQuizHistory = async (req, res) => {
  try {
    const attempts = await QuizAttempt.find({ user: req.user.id })
      .populate({
        path: "quiz",
        select: "title techStack difficulty questions passingScore",
      })
      .sort({ createdAt: -1 })
      .lean();

    // Format the response with detailed history
    const history = attempts.map((attempt) => ({
      attemptId: attempt._id,
      quizTitle: attempt.quiz.title,
      techStack: attempt.quiz.techStack,
      difficulty: attempt.quiz.difficulty,
      score: attempt.score,
      percentage: attempt.percentage,
      passed: attempt.passed,
      passingScore: attempt.quiz.passingScore,
      completedAt: attempt.completedAt,
      timeSpent: attempt.timeSpent,
      totalQuestions: attempt.quiz.questions.length,
      answers: attempt.answers.map((ans, index) => ({
        questionIndex: ans.questionIndex,
        question: attempt.quiz.questions[ans.questionIndex]?.question,
        options: attempt.quiz.questions[ans.questionIndex]?.options,
        userAnswer: ans.selectedAnswer,
        correctAnswer: attempt.quiz.questions[ans.questionIndex]?.correctAnswer,
        isCorrect: ans.isCorrect,
        explanation: attempt.quiz.questions[ans.questionIndex]?.explanation,
      })),
    }));

    res.status(200).json({
      success: true,
      data: history,
      total: history.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Generate and start a quiz instantly
// @route   POST /api/quiz/start
// @access  Private
export const startQuiz = async (req, res) => {
  try {
    const { techStack, difficulty, numberOfQuestions = 10 } = req.body;

    if (!techStack || !difficulty) {
      return res.status(400).json({
        success: false,
        message: "Technology and difficulty are required",
      });
    }

    console.log(
      `📝 Generating quiz: ${techStack} - ${difficulty} - ${numberOfQuestions} questions`
    );

    // Get API key
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    const prompt = `Generate ${numberOfQuestions} multiple-choice quiz questions about ${techStack} at ${difficulty} level.

For each question, provide:
1. The question text
2. Four options (A, B, C, D)
3. The correct answer index (0-3)
4. A brief explanation of why the answer is correct

Format the response as a valid JSON array with this structure:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Explanation here",
    "points": 1
  }
]

Make sure the questions are:
- Clear and unambiguous
- ${
      difficulty === "Beginner"
        ? "Focus on fundamental concepts"
        : difficulty === "Intermediate"
        ? "Include practical scenarios and common patterns"
        : "Cover advanced concepts, edge cases, and optimization"
    }
- Relevant to real-world ${techStack} development
- Educational and informative

Return ONLY the JSON array, no additional text.`;

    // Call Gemini API using REST endpoint (using gemini-2.5-flash which is stable)
    console.log(`🤖 Calling Gemini API with model: gemini-2.5-flash...`);

    let response;
    let retries = 3;
    let lastError;

    // Retry logic for overloaded API
    for (let i = 0; i < retries; i++) {
      try {
        response = await axios.post(
          `${GEMINI_API_BASE}/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
          {
            contents: [
              {
                parts: [
                  {
                    text: prompt,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.7,
              topK: 40,
              topP: 0.95,
            },
          },
          {
            timeout: 30000, // 30 second timeout
          }
        );
        console.log(`✅ Gemini API response received`);
        break; // Success, exit retry loop
      } catch (error) {
        lastError = error;
        console.error(
          `❌ Attempt ${i + 1} failed:`,
          error.response?.data || error.message
        );

        if (
          error.response?.status === 503 ||
          error.response?.data?.error?.status === "UNAVAILABLE"
        ) {
          if (i < retries - 1) {
            const waitTime = (i + 1) * 2000; // 2s, 4s, 6s
            console.log(`⏳ Waiting ${waitTime}ms before retry...`);
            await new Promise((resolve) => setTimeout(resolve, waitTime));
          }
        } else {
          // For other errors, don't retry
          break;
        }
      }
    }

    if (!response) {
      console.error("Failed to get response from Gemini API after retries");
      console.log("🔄 Falling back to pre-generated questions...");
      
      // Fallback to pre-generated questions
      const fallbackQuestions = generateFallbackQuestions(techStack, difficulty, numberOfQuestions);
      
      if (fallbackQuestions && fallbackQuestions.length > 0) {
        // Create quiz with fallback questions
        const quiz = await Quiz.create({
          title: `${techStack} ${difficulty} Quiz`,
          description: `A ${difficulty.toLowerCase()} level quiz on ${techStack}`,
          techStack,
          difficulty,
          questions: fallbackQuestions,
          duration: numberOfQuestions * 2,
          passingScore: 70,
          createdBy: req.user.id,
          isActive: true,
        });

        const quizData = quiz.toObject();
        quizData.questions = quizData.questions.map((q) => ({
          question: q.question,
          options: q.options,
          points: q.points,
        }));

        return res.status(201).json({
          success: true,
          data: quizData,
          message: "Quiz generated using fallback questions (AI service unavailable)",
        });
      }
      
      return res.status(503).json({
        success: false,
        message:
          "The AI service is currently overloaded. Please try again in a few moments.",
        error: lastError?.response?.data || lastError?.message,
      });
    }

    const text = response.data.candidates[0].content.parts[0].text;

    // Parse the JSON response
    let questions;
    try {
      const jsonText = text
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
      questions = JSON.parse(jsonText);
    } catch (parseError) {
      console.error("Error parsing AI response:", parseError);
      return res.status(500).json({
        success: false,
        message: "Failed to parse AI-generated questions. Please try again.",
      });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(500).json({
        success: false,
        message: "Failed to generate valid questions. Please try again.",
      });
    }

    // Create a temporary quiz session
    const quiz = await Quiz.create({
      title: `${techStack} ${difficulty} Quiz`,
      description: `A ${difficulty.toLowerCase()} level quiz on ${techStack}`,
      techStack,
      difficulty,
      questions,
      duration: numberOfQuestions * 2, // 2 minutes per question
      passingScore: 70,
      createdBy: req.user.id,
      isActive: true,
    });

    // Return quiz without correct answers
    const quizData = quiz.toObject();
    quizData.questions = quizData.questions.map((q) => ({
      question: q.question,
      options: q.options,
      points: q.points,
    }));

    res.status(200).json({
      success: true,
      data: quizData,
    });
  } catch (error) {
    console.error("Error starting quiz:", error);
    console.error("Error details:", error.response?.data || error.message);

    // Provide specific error messages
    let errorMessage = "Failed to start quiz";
    if (error.message.includes("GEMINI_API_KEY")) {
      errorMessage = "AI service is not configured. Please contact support.";
    } else if (error.message.includes("API key not valid")) {
      errorMessage =
        "AI service authentication failed. Please contact support.";
    } else if (error.message.includes("quota")) {
      errorMessage = "AI service quota exceeded. Please try again later.";
    } else if (error.message.includes("model")) {
      errorMessage = "AI model error. Please try again.";
    } else if (error.response?.data) {
      errorMessage = `API Error: ${JSON.stringify(error.response.data)}`;
    } else if (error.message) {
      errorMessage = error.message;
    }

    res.status(500).json({
      success: false,
      message: errorMessage,
    });
  }
};

// @desc    Submit quiz attempt
// @route   POST /api/quiz/:id/submit
// @access  Private
export const submitQuiz = async (req, res) => {
  try {
    const { answers, startedAt, completedAt } = req.body;

    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    // Calculate score
    let score = 0;
    let totalPoints = 0;
    const processedAnswers = [];

    quiz.questions.forEach((question, index) => {
      const userAnswer = answers.find((a) => a.questionIndex === index);
      const isCorrect =
        userAnswer && userAnswer.selectedAnswer === question.correctAnswer;

      if (isCorrect) {
        score += question.points;
      }

      totalPoints += question.points;

      processedAnswers.push({
        questionIndex: index,
        selectedAnswer: userAnswer?.selectedAnswer,
        isCorrect,
        timeTaken: userAnswer?.timeTaken || 0,
      });
    });

    const percentage = (score / totalPoints) * 100;
    const passed = percentage >= quiz.passingScore;

    // Create quiz attempt
    const attempt = await QuizAttempt.create({
      user: req.user.id,
      quiz: quiz._id,
      answers: processedAnswers,
      score,
      percentage,
      passed,
      timeSpent: (new Date(completedAt) - new Date(startedAt)) / 1000,
      startedAt,
      completedAt,
    });

    // Update quiz attempts count
    quiz.attempts += 1;
    await quiz.save();

    // Populate attempt with detailed results including feedback
    const populatedAttempt = await QuizAttempt.findById(attempt._id).populate({
      path: "quiz",
      select: "title techStack difficulty questions passingScore",
    });

    // Prepare detailed feedback
    const feedback = {
      score,
      totalPoints,
      percentage,
      passed,
      passingScore: quiz.passingScore,
      timeSpent: Math.round(
        (new Date(completedAt) - new Date(startedAt)) / 1000
      ),
      questionResults: quiz.questions.map((question, index) => {
        const userAnswer = answers.find((a) => a.questionIndex === index);
        const isCorrect =
          userAnswer && userAnswer.selectedAnswer === question.correctAnswer;

        return {
          questionIndex: index,
          question: question.question,
          options: question.options,
          userAnswer: userAnswer?.selectedAnswer,
          correctAnswer: question.correctAnswer,
          isCorrect,
          explanation: question.explanation,
          points: question.points,
          earnedPoints: isCorrect ? question.points : 0,
        };
      }),
      strengths: [],
      improvements: [],
    };

    // Calculate performance insights
    const correctAnswers = feedback.questionResults.filter(
      (q) => q.isCorrect
    ).length;
    const incorrectAnswers = feedback.questionResults.filter(
      (q) => !q.isCorrect
    ).length;

    if (percentage >= 90) {
      feedback.strengths.push("Excellent understanding of the topic!");
      feedback.strengths.push(
        `You answered ${correctAnswers} out of ${quiz.questions.length} questions correctly.`
      );
    } else if (percentage >= 70) {
      feedback.strengths.push("Good performance overall.");
      feedback.improvements.push(
        "Review the topics you missed to strengthen your knowledge."
      );
    } else if (percentage >= 50) {
      feedback.improvements.push("You need more practice with this topic.");
      feedback.improvements.push(
        `Focus on understanding the ${incorrectAnswers} questions you got wrong.`
      );
    } else {
      feedback.improvements.push(
        "Consider reviewing the fundamentals of this topic."
      );
      feedback.improvements.push(
        "Take time to study each concept before retaking the quiz."
      );
    }

    // Add time-based feedback
    const avgTimePerQuestion = feedback.timeSpent / quiz.questions.length;
    if (avgTimePerQuestion < 30) {
      feedback.improvements.push(
        "Try to spend more time on each question to ensure accuracy."
      );
    }

    res.status(201).json({
      success: true,
      data: {
        attempt: populatedAttempt,
        feedback,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get user quiz attempts
// @route   GET /api/quiz/attempts
// @access  Private
export const getUserAttempts = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const attempts = await QuizAttempt.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate("quiz", "title techStack difficulty")
      .exec();

    const count = await QuizAttempt.countDocuments({ user: req.user.id });

    res.status(200).json({
      success: true,
      data: attempts,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get quiz attempt by ID
// @route   GET /api/quiz/attempts/:id
// @access  Private
export const getAttemptById = async (req, res) => {
  try {
    const attempt = await QuizAttempt.findOne({
      _id: req.params.id,
      user: req.user.id,
    }).populate({
      path: "quiz",
      select: "title techStack difficulty questions",
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Attempt not found",
      });
    }

    res.status(200).json({
      success: true,
      data: attempt,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Create quiz
// @route   POST /api/quiz
// @access  Private
export const createQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.create({
      ...req.body,
      createdBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      data: quiz,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Generate quiz questions using AI
// @route   POST /api/quiz/generate
// @access  Private
export const generateQuizQuestions = async (req, res) => {
  try {
    const { techStack, difficulty, numberOfQuestions = 10 } = req.body;

    if (!techStack || !difficulty) {
      return res.status(400).json({
        success: false,
        message: "Technology and difficulty are required",
      });
    }

    const genAI = getGeminiAI();
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `Generate ${numberOfQuestions} multiple-choice quiz questions about ${techStack} at ${difficulty} level.

For each question, provide:
1. The question text
2. Four options (A, B, C, D)
3. The correct answer index (0-3)
4. A brief explanation of why the answer is correct

Format the response as a valid JSON array with this structure:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Explanation here",
    "points": 1
  }
]

Make sure the questions are:
- Clear and unambiguous
- ${
      difficulty === "Beginner"
        ? "Focus on fundamental concepts"
        : difficulty === "Intermediate"
        ? "Include practical scenarios and common patterns"
        : "Cover advanced concepts, edge cases, and optimization"
    }
- Relevant to real-world ${techStack} development
- Educational and informative

Return ONLY the JSON array, no additional text.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse the JSON response
    let questions;
    try {
      // Remove any markdown code blocks if present
      const jsonText = text
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
      questions = JSON.parse(jsonText);
    } catch (parseError) {
      console.error("Error parsing AI response:", parseError);
      return res.status(500).json({
        success: false,
        message: "Failed to parse AI-generated questions. Please try again.",
      });
    }

    // Validate the questions
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(500).json({
        success: false,
        message: "Failed to generate valid questions. Please try again.",
      });
    }

    res.status(200).json({
      success: true,
      data: questions,
    });
  } catch (error) {
    console.error("Error generating quiz:", error);

    // Provide specific error messages
    let errorMessage = "Failed to generate quiz questions";
    if (error.message.includes("GEMINI_API_KEY")) {
      errorMessage = "AI service is not configured. Please contact support.";
    } else if (error.message.includes("API key not valid")) {
      errorMessage =
        "AI service authentication failed. Please contact support.";
    } else if (error.message.includes("quota")) {
      errorMessage = "AI service quota exceeded. Please try again later.";
    } else if (error.message.includes("model")) {
      errorMessage = "AI model error. Please try again.";
    } else if (error.message) {
      errorMessage = error.message;
    }

    res.status(500).json({
      success: false,
      message: errorMessage,
    });
  }
};

// @desc    Get quiz statistics
// @route   GET /api/quiz/:id/stats
// @access  Private
export const getQuizStats = async (req, res) => {
  try {
    const stats = await QuizAttempt.aggregate([
      { $match: { quiz: req.params.id } },
      {
        $group: {
          _id: null,
          totalAttempts: { $sum: 1 },
          avgScore: { $avg: "$percentage" },
          passRate: {
            $avg: { $cond: ["$passed", 1, 0] },
          },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: stats[0] || { totalAttempts: 0, avgScore: 0, passRate: 0 },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
