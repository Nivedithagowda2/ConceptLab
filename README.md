# ConceptLab 3D Explorer

### Learn by Seeing, Explore by Doing

ConceptLab 3D Explorer is an interactive, web-based educational platform designed to help students understand complex concepts through 3D visualization and guided exploration.

Instead of depending only on textbooks and traditional 2D diagrams, students can explore educational models, rotate and zoom objects, select supported components, read explanations and test their understanding through quizzes.

The platform covers Biology, Physics, Chemistry and Mathematics.

---

## Table of Contents

1. Project Overview
2. Objectives
3. Features
4. Technologies Used
5. System Architecture
6. Project Folder Structure
7. How the Application Works
8. Installation and Setup
9. Environment Variables and API Security
10. Running the Application
11. Testing
12. Current Limitations
13. Future Enhancements
14. Contributors

---

## 1. Project Overview

ConceptLab 3D Explorer aims to make education more visual, interactive and understandable.

Students can choose a subject, open a lesson and explore its corresponding 3D educational model. They can interact with supported model components and access explanations to understand their structure and function.

The current project version includes 14 lessons across four subject areas.

**Subjects covered:**

- Biology
- Physics
- Chemistry
- Mathematics

The project also provides quizzes and an optional AI-powered learning assistant.

## 2. Objectives

- Develop an interactive 3D educational platform.
- Make difficult concepts easier to understand through visualization.
- Provide educational content across multiple subjects.
- Allow students to rotate and zoom 3D models.
- Explain the structure and function of supported components.
- Provide detailed internal views for selected models.
- Include quizzes to evaluate student understanding.
- Provide optional AI-based learning assistance.

## 3. Features

### Interactive 3D Visualization

- Display educational 3D scenes using Three.js.
- Rotate and zoom supported models.
- Select supported components.
- Display labels and explanations.
- Explore detailed internal structures for selected topics.

### Subject-Based Learning

Students can explore lessons from Biology, Physics, Chemistry and Mathematics.

### Interactive Learning

- Lesson-based explanations.
- Interactive visual elements.
- Topic-specific learning activities.
- Quizzes to test understanding.

### AI Learning Assistant

The optional AI assistant allows students to ask questions about lessons.

The backend sends the student's question and relevant lesson context to an external AI service and returns the generated response.

### Browser Storage

LocalStorage is used for supported local learning-progress information.

---

## 4. Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Creates the webpage structure. |
| CSS3 | Handles styling, layout and appearance. |
| JavaScript | Implements application logic and interactions. |
| Three.js | Creates and renders interactive 3D scenes. |
| Node.js | Runs the backend application server. |
| npm | Runs project scripts and supports setup. |
| Browser LocalStorage | Stores supported local progress information. |
| Groq API | Provides optional AI learning assistance. |

**Important:** Three.js is a JavaScript 3D library, not a separate backend framework. The project uses Node.js built-in server functionality rather than Express.js.

---

## 5. System Architecture

The project follows a browser-based frontend and Node.js backend architecture.

```text
                 STUDENT / USER
                       |
                       v
               WEB APPLICATION
                       |
             HTML + CSS + JavaScript
                       |
                       v
              APPLICATION LOGIC
                       |
             +---------+---------+
             |                   |
             v                   v
         Three.js            Lesson Data
             |                   |
             v                   v
        3D Visualization    Explanations
             |
             v
       Student Interaction
             |
             v
           Quizzes

                       |
                       v
                NODE.JS SERVER
                       |
                       v
             Optional AI Integration
                       |
                       v
                   GROQ API
```

### Frontend

The frontend is the part of the application that students see and interact with.

It is developed using HTML, CSS and JavaScript.

### 3D Rendering Layer

Three.js manages:

- 3D scenes.
- Cameras.
- Geometry and materials.
- Lighting.
- Rendering.
- Interactive model behaviour.

### Backend

Node.js runs the application server and handles server-side requests.

It also supports communication with the external AI service.

### AI Integration

The AI assistant uses the Groq API when the required environment configuration is available.

---

## 6. Project Folder Structure

The main project files are organized as follows:

```text
ConceptLab-Student-Login/
│
├── index.html
│
├── css/
│   └── style.css
│
├── js/
│   ├── topics.js
│   └── app.js
│
├── scripts/
│   └── smoke-test.js
│
├── server.js
│
├── package.json
├── package-lock.json
│
├── .env.example
├── .gitignore
│
├── README.md
├── START_HERE.txt
├── TEST_REPORT.md
└── BUGS_FIXED.md
```

### Explanation of Important Files

**1. index.html**

- Main entry point of the web application.
- Defines the webpage structure.
- Provides the containers and interface elements used by the application.
- Connects the required stylesheets and JavaScript files.

**2. css/style.css**

- Controls the visual design of the application.
- Defines colours, fonts, spacing and layout.
- Styles buttons, navigation, lesson sections and other interface elements.

**3. js/topics.js**

- Contains educational topic and lesson definitions.
- Organizes subject and lesson information.
- Provides lesson-related content used by the application.

**4. js/app.js**

This is one of the main files of the project.

It manages:

- Application initialization.
- Subject and lesson selection.
- Lesson content display.
- Three.js scene creation and interaction.
- Camera and model behaviour.
- Component selection.
- Explanations and detailed views.
- Quiz functionality.
- Communication with the backend for AI assistance.

**5. server.js**

- Starts the Node.js backend server.
- Handles HTTP requests.
- Serves the application files.
- Provides the `/api/teacher` endpoint for AI assistance.
- Reads private API configuration from the server environment.

**6. package.json**

- Contains project metadata.
- Defines npm scripts.
- Specifies project configuration.

**7. package-lock.json**

- Records the dependency tree used by npm.
- Helps maintain consistent installation information.

**8. scripts/smoke-test.js**

- Runs basic automated project checks.
- Checks important lesson and application data.

**9. .env.example**

- Shows the environment variables required for configuration.
- Contains placeholder values instead of private API credentials.

**10. .gitignore**

- Prevents private environment files, dependencies and unnecessary files from being added to Git.

**11. TEST_REPORT.md**

- Describes the checks performed on the project.
- Records passed tests and testing limitations.

**12. BUGS_FIXED.md**

- Documents important issues identified in earlier versions.
- Describes the corrections made to the application.

---

## 7. How the Application Works

The basic application workflow is:

1. The student opens the ConceptLab website.
2. The student selects a subject.
3. The student chooses a lesson.
4. The application loads the corresponding educational content.
5. Three.js displays the interactive 3D scene.
6. The student rotates, zooms or selects supported model components.
7. The application displays relevant explanations.
8. The student attempts the quiz.
9. The application provides quiz feedback.

### Example: Biology Learning

A student opens an animal cell lesson.

The student can explore the cell and select supported components such as the nucleus or mitochondrion.

For supported structures, the application provides a more detailed internal view and explanations of the selected parts.

---

## 8. Installation and Setup

### Prerequisites

Install the following software:

- Node.js
- npm
- Visual Studio Code
- Google Chrome or Microsoft Edge
- Git

### Step 1: Clone the Repository

```bash
git clone https://github.com/Nivedithagowda2/ConceptLab.git
```

### Step 2: Open the Project Folder

```bash
cd ConceptLab
```

Make sure you are inside the folder containing `package.json`.

### Step 3: Install Project Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a local `.env` file using `.env.example` as a reference.

Add your own API key if you want to enable the AI assistant.

### Step 5: Start the Application

```bash
npm start
```

### Step 6: Open the Application

Open your browser and visit:

```text
http://localhost:3000
```

---

## 9. Environment Variables and API Security

The AI assistant requires private API configuration.

Example `.env` file:

```env
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=your_configured_model_name
```



---

## 10. Testing

The project includes basic automated checks.

The recorded tests include:

- JavaScript syntax validation.
- Lesson and subject data validation.
- Quiz data checks.
- Scene construction checks.
- Application server HTTP checks.
- AI endpoint input validation.
- Environment-file access protection.

Run the project tests using:

```bash
npm test
```

---

---

## 12. Future Enhancements

- Add more lessons and educational 3D models.
- Include Computer Science and Artificial Intelligence topics.
- Improve internal 3D exploration.
- Add virtual scientific experiments.
- Improve AI-based explanations and learning assistance.
- Add regional-language support and voice explanations.
- Introduce database-based student progress tracking.
- Develop a teacher dashboard.
- Improve mobile and tablet support.
- Add offline learning capabilities.

---



---

## 14. Conclusion

ConceptLab 3D Explorer provides an interactive approach to education by combining web technologies and 3D visualization.

It helps students explore educational concepts, understand supported model components, read explanations and test their knowledge through quizzes.

The project aims to make learning more visual, engaging and easier to understand.

---

**ConceptLab 3D Explorer – Learn by Seeing, Explore by Doing.**
