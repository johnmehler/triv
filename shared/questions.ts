import type { TriviaQuestion } from './types';

export const QUESTION_BANK: TriviaQuestion[] = [
	// ---------- Science ----------
	{ id: 'sci-1', category: 'Science', question: 'What is the chemical symbol for gold?', choices: ['Ag', 'Au', 'Gd', 'Go'], answer: 1, fact: 'Au comes from aurum, the Latin word for gold.' },
	{ id: 'sci-2', category: 'Science', question: 'Which planet is known as the Red Planet?', choices: ['Venus', 'Mars', 'Jupiter', 'Mercury'], answer: 1, fact: 'Mars looks red because of iron oxide — rust — on its surface.' },
	{ id: 'sci-3', category: 'Science', question: 'Roughly how fast does light travel in a vacuum?', choices: ['300 km/s', '3,000 km/s', '300,000 km/s', '3,000,000 km/s'], answer: 2 },
	{ id: 'sci-4', category: 'Science', question: 'What is the chemical formula for water?', choices: ['CO₂', 'H₂O₂', 'H₂O', 'O₂'], answer: 2 },
	{ id: 'sci-5', category: 'Science', question: 'Which organelle is known as the powerhouse of the cell?', choices: ['Nucleus', 'Ribosome', 'Mitochondria', 'Golgi apparatus'], answer: 2 },
	{ id: 'sci-6', category: 'Science', question: 'Which is the largest planet in our solar system?', choices: ['Saturn', 'Neptune', 'Jupiter', 'Uranus'], answer: 2 },
	{ id: 'sci-7', category: 'Science', question: 'What is the pH of pure water at 25°C?', choices: ['0', '5', '7', '14'], answer: 2 },
	{ id: 'sci-8', category: 'Science', question: 'Which element has atomic number 1?', choices: ['Helium', 'Oxygen', 'Hydrogen', 'Carbon'], answer: 2 },
	{ id: 'sci-9', category: 'Science', question: 'Which blood cells carry oxygen through the body?', choices: ['White blood cells', 'Platelets', 'Plasma cells', 'Red blood cells'], answer: 3 },
	{ id: 'sci-10', category: 'Science', question: 'How many bones are in the adult human body?', choices: ['186', '206', '226', '256'], answer: 1, fact: 'Babies are born with about 300 bones that fuse as they grow.' },

	// ---------- History ----------
	{ id: 'his-1', category: 'History', question: 'In what year did humans first walk on the Moon?', choices: ['1959', '1969', '1972', '1975'], answer: 1 },
	{ id: 'his-2', category: 'History', question: 'The Berlin Wall fell in which year?', choices: ['1979', '1985', '1989', '1991'], answer: 2 },
	{ id: 'his-3', category: 'History', question: 'World War I began in which year?', choices: ['1914', '1917', '1939', '1941'], answer: 0 },
	{ id: 'his-4', category: 'History', question: 'Who was the first President of the United States?', choices: ['Thomas Jefferson', 'John Adams', 'George Washington', 'Benjamin Franklin'], answer: 2 },
	{ id: 'his-5', category: 'History', question: 'Ancient Egyptians wrote using which script?', choices: ['Cuneiform', 'Hieroglyphs', 'Sanskrit', 'Linear B'], answer: 1 },
	{ id: 'his-6', category: 'History', question: 'In what year did the Titanic sink?', choices: ['1905', '1912', '1918', '1923'], answer: 1 },
	{ id: 'his-7', category: 'History', question: 'The Renaissance began in which European country?', choices: ['France', 'England', 'Spain', 'Italy'], answer: 3 },
	{ id: 'his-8', category: 'History', question: 'The American Civil War began in which year?', choices: ['1855', '1861', '1865', '1869'], answer: 1 },
	{ id: 'his-9', category: 'History', question: 'Who was the first human to travel into space?', choices: ['Alan Shepard', 'Yuri Gagarin', 'Neil Armstrong', 'Buzz Aldrin'], answer: 1 },
	{ id: 'his-10', category: 'History', question: 'The Magna Carta was signed in which year?', choices: ['1066', '1215', '1348', '1485'], answer: 1, fact: 'King John sealed it at Runnymede in 1215.' },

	// ---------- Geography ----------
	{ id: 'geo-1', category: 'Geography', question: 'Which is the largest ocean on Earth?', choices: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answer: 3 },
	{ id: 'geo-2', category: 'Geography', question: 'What is the capital of Japan?', choices: ['Kyoto', 'Osaka', 'Tokyo', 'Seoul'], answer: 2 },
	{ id: 'geo-3', category: 'Geography', question: 'What is the capital of Australia?', choices: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], answer: 2, fact: 'Canberra was purpose-built as a compromise between Sydney and Melbourne.' },
	{ id: 'geo-4', category: 'Geography', question: 'The Sahara Desert is located on which continent?', choices: ['Asia', 'Africa', 'Australia', 'South America'], answer: 1 },
	{ id: 'geo-5', category: 'Geography', question: 'Mount Everest sits in which mountain range?', choices: ['The Andes', 'The Alps', 'The Rockies', 'The Himalayas'], answer: 3 },
	{ id: 'geo-6', category: 'Geography', question: 'Which is the largest country in the world by area?', choices: ['Canada', 'Russia', 'China', 'United States'], answer: 1 },
	{ id: 'geo-7', category: 'Geography', question: 'What is the capital of Canada?', choices: ['Toronto', 'Ottawa', 'Vancouver', 'Montreal'], answer: 1 },
	{ id: 'geo-8', category: 'Geography', question: 'Most of the Amazon rainforest lies within which country?', choices: ['Peru', 'Colombia', 'Brazil', 'Argentina'], answer: 2 },
	{ id: 'geo-9', category: 'Geography', question: 'Which country has the largest population in the world?', choices: ['China', 'United States', 'India', 'Indonesia'], answer: 2, fact: 'India passed China as the most populous country in 2023.' },
	{ id: 'geo-10', category: 'Geography', question: 'Which strait separates Europe from Africa?', choices: ['Strait of Hormuz', 'Strait of Gibraltar', 'Bosporus', 'Dover'], answer: 1 },

	// ---------- Sports ----------
	{ id: 'spo-1', category: 'Sports', question: 'How many rings appear on the Olympic flag?', choices: ['4', '5', '6', '7'], answer: 1 },
	{ id: 'spo-2', category: 'Sports', question: 'The FIFA World Cup is held every how many years?', choices: ['2', '3', '4', '5'], answer: 2 },
	{ id: 'spo-3', category: 'Sports', question: 'How many Grand Slam tournaments are there in tennis?', choices: ['3', '4', '5', '6'], answer: 1 },
	{ id: 'spo-4', category: 'Sports', question: 'How many players does each basketball team put on the court?', choices: ['4', '5', '6', '7'], answer: 1 },
	{ id: 'spo-5', category: 'Sports', question: 'Modern football (soccer) rules were first codified in which country?', choices: ['Brazil', 'Germany', 'England', 'Argentina'], answer: 2 },
	{ id: 'spo-6', category: 'Sports', question: 'What is the official marathon distance?', choices: ['40.0 km', '42.2 km', '45.0 km', '50.0 km'], answer: 1, fact: '42.195 km traces back to the 1908 London Olympics course.' },
	{ id: 'spo-7', category: 'Sports', question: 'The Tour de France is a race in which sport?', choices: ['Motor racing', 'Cycling', 'Running', 'Sailing'], answer: 1 },
	{ id: 'spo-8', category: 'Sports', question: 'Which sport uses a shuttlecock?', choices: ['Tennis', 'Squash', 'Badminton', 'Table tennis'], answer: 2 },
	{ id: 'spo-9', category: 'Sports', question: 'How many holes are played in a standard round of golf?', choices: ['9', '12', '18', '24'], answer: 2 },
	{ id: 'spo-10', category: 'Sports', question: 'The Super Bowl is the championship of which sport?', choices: ['Baseball', 'Basketball', 'Hockey', 'American football'], answer: 3 },

	// ---------- Movies & TV ----------
	{ id: 'mov-1', category: 'Movies & TV', question: '"May the Force be with you" is from which franchise?', choices: ['Star Trek', 'Star Wars', 'Guardians of the Galaxy', 'Dune'], answer: 1 },
	{ id: 'mov-2', category: 'Movies & TV', question: 'Which film is the highest-grossing of all time?', choices: ['Titanic', 'Avengers: Endgame', 'Avatar', 'Star Wars: The Force Awakens'], answer: 2 },
	{ id: 'mov-3', category: 'Movies & TV', question: 'Who directed both Jaws and E.T.?', choices: ['George Lucas', 'James Cameron', 'Steven Spielberg', 'Ridley Scott'], answer: 2 },
	{ id: 'mov-4', category: 'Movies & TV', question: '"I\'ll be back" is the famous line from which film?', choices: ['Predator', 'The Terminator', 'Commando', 'Total Recall'], answer: 1 },
	{ id: 'mov-5', category: 'Movies & TV', question: 'The TV show Friends is set in which city?', choices: ['Los Angeles', 'Chicago', 'Boston', 'New York'], answer: 3 },
	{ id: 'mov-6', category: 'Movies & TV', question: '"Winter is coming" is the motto of which fictional house?', choices: ['House Lannister', 'House Stark', 'House Targaryen', 'House Baratheon'], answer: 1, fact: 'The Stark words: "Winter is coming."' },
	{ id: 'mov-7', category: 'Movies & TV', question: 'Which actor played Iron Man in the Marvel films?', choices: ['Chris Evans', 'Robert Downey Jr.', 'Mark Ruffalo', 'Chris Hemsworth'], answer: 1 },
	{ id: 'mov-8', category: 'Movies & TV', question: 'Toy Story was produced by which studio?', choices: ['DreamWorks', 'Pixar', 'Illumination', 'Blue Sky'], answer: 1 },
	{ id: 'mov-9', category: 'Movies & TV', question: '"Here\'s looking at you, kid" is from which film?', choices: ['The Maltese Falcon', 'Casablanca', 'Gone with the Wind', 'Citizen Kane'], answer: 1 },
	{ id: 'mov-10', category: 'Movies & TV', question: '"You complete me" is a famous line from which film?', choices: ['Jerry Maguire', 'As Good as It Gets', 'The Notebook', 'Pretty Woman'], answer: 0 },

	// ---------- Music ----------
	{ id: 'mus-1', category: 'Music', question: 'The Beatles formed in which English city?', choices: ['London', 'Manchester', 'Liverpool', 'Birmingham'], answer: 2 },
	{ id: 'mus-2', category: 'Music', question: 'Michael Jackson is known by which nickname?', choices: ['The Boss', 'The King of Pop', 'The Prince of Pop', 'The Gloved One'], answer: 1 },
	{ id: 'mus-3', category: 'Music', question: 'How many keys does a standard piano have?', choices: ['76', '82', '88', '96'], answer: 2 },
	{ id: 'mus-4', category: 'Music', question: 'Elvis Presley is known by which nickname?', choices: ['The Boss', 'The King', 'The Crooner', 'The Chairman'], answer: 1 },
	{ id: 'mus-5', category: 'Music', question: 'Who was the lead singer of Queen?', choices: ['Brian May', 'Roger Taylor', 'John Deacon', 'Freddie Mercury'], answer: 3 },
	{ id: 'mus-6', category: 'Music', question: 'In music, what does BPM stand for?', choices: ['Beats Per Measure', 'Beats Per Minute', 'Bars Per Measure', 'Beats Per Melody'], answer: 1 },
	{ id: 'mus-7', category: 'Music', question: 'The Woodstock music festival took place in which year?', choices: ['1967', '1969', '1971', '1973'], answer: 1 },
	{ id: 'mus-8', category: 'Music', question: '"Hotel California" was recorded by which band?', choices: ['The Eagles', 'Fleetwood Mac', 'The Doors', 'Lynyrd Skynyrd'], answer: 0 },
	{ id: 'mus-9', category: 'Music', question: 'Reggae music originated in which country?', choices: ['Brazil', 'Jamaica', 'Cuba', 'South Africa'], answer: 1 },
	{ id: 'mus-10', category: 'Music', question: 'Beethoven composed much of his greatest work after losing what?', choices: ['His sight', 'His hearing', 'His voice', 'The use of his hands'], answer: 1 },

	// ---------- Technology ----------
	{ id: 'tec-1', category: 'Technology', question: 'Who invented the World Wide Web?', choices: ['Bill Gates', 'Steve Jobs', 'Tim Berners-Lee', 'Alan Turing'], answer: 2, fact: 'Berners-Lee proposed it at CERN in 1989.' },
	{ id: 'tec-2', category: 'Technology', question: 'What does HTML stand for?', choices: ['HyperText Markup Language', 'HighText Machine Language', 'Home Tool Markup Language', 'Hyperlinks and Text Markup Language'], answer: 0 },
	{ id: 'tec-3', category: 'Technology', question: 'How many bits are in one byte?', choices: ['4', '8', '16', '32'], answer: 1 },
	{ id: 'tec-4', category: 'Technology', question: 'The first "computer bug" was literally what?', choices: ['A software virus', 'A moth', 'A broken transistor', 'A loose wire'], answer: 1, fact: 'Found taped into a logbook at Harvard in 1947.' },
	{ id: 'tec-5', category: 'Technology', question: 'JavaScript was famously created in about how many days?', choices: ['10 days', '10 weeks', '10 months', '1 year'], answer: 0, fact: 'Brendan Eich built the first version in about 10 days in 1995.' },
	{ id: 'tec-6', category: 'Technology', question: 'In what year was the first iPhone released?', choices: ['2005', '2007', '2009', '2010'], answer: 1 },
	{ id: 'tec-7', category: 'Technology', question: 'What does CPU stand for?', choices: ['Central Processing Unit', 'Computer Personal Unit', 'Core Processing Utility', 'Central Program Utility'], answer: 0 },
	{ id: 'tec-8', category: 'Technology', question: 'Which company develops the Windows operating system?', choices: ['Apple', 'IBM', 'Microsoft', 'Intel'], answer: 2 },
	{ id: 'tec-9', category: 'Technology', question: 'What does GPS stand for?', choices: ['Global Positioning System', 'General Positioning Service', 'Geographic Pointing System', 'Global Parcel Service'], answer: 0 },
	{ id: 'tec-10', category: 'Technology', question: 'Ada Lovelace is considered the first person to do what?', choices: ['Build a computer', 'Write a computer program', 'Invent the transistor', 'Design a microchip'], answer: 1 },

	// ---------- Literature ----------
	{ id: 'lit-1', category: 'Literature', question: '"To be or not to be" is a soliloquy from which Shakespeare play?', choices: ['Macbeth', 'Hamlet', 'Othello', 'King Lear'], answer: 1 },
	{ id: 'lit-2', category: 'Literature', question: 'Who wrote both 1984 and Animal Farm?', choices: ['Aldous Huxley', 'George Orwell', 'Ray Bradbury', 'Franz Kafka'], answer: 1 },
	{ id: 'lit-3', category: 'Literature', question: 'Who wrote the Harry Potter series?', choices: ['J.R.R. Tolkien', 'J.K. Rowling', 'C.S. Lewis', 'Roald Dahl'], answer: 1 },
	{ id: 'lit-4', category: 'Literature', question: '"It was the best of times, it was the worst of times" opens which novel?', choices: ['Great Expectations', 'A Tale of Two Cities', 'Oliver Twist', 'David Copperfield'], answer: 1 },
	{ id: 'lit-5', category: 'Literature', question: 'Who wrote Moby-Dick?', choices: ['Nathaniel Hawthorne', 'Herman Melville', 'Walt Whitman', 'Edgar Allan Poe'], answer: 1 },
	{ id: 'lit-6', category: 'Literature', question: 'Don Quixote was written by which author?', choices: ['Lope de Vega', 'Miguel de Cervantes', 'Pablo Neruda', 'Gabriel García Márquez'], answer: 1 },
	{ id: 'lit-7', category: 'Literature', question: 'Who wrote the poem "The Raven"?', choices: ['Edgar Allan Poe', 'Emily Dickinson', 'Walt Whitman', 'Robert Frost'], answer: 0 },
	{ id: 'lit-8', category: 'Literature', question: 'The Great Gatsby was written by which author?', choices: ['Ernest Hemingway', 'F. Scott Fitzgerald', 'John Steinbeck', 'William Faulkner'], answer: 1 },
	{ id: 'lit-9', category: 'Literature', question: 'Sherlock Holmes was created by which author?', choices: ['Agatha Christie', 'Arthur Conan Doyle', 'G.K. Chesterton', 'Edgar Rice Burroughs'], answer: 1 },
	{ id: 'lit-10', category: 'Literature', question: 'Jane Austen is best known for writing which novel?', choices: ['Emma', 'Pride and Prejudice', 'Persuasion', 'Sense and Sensibility'], answer: 1 }
];

function shuffle<T>(arr: T[]): T[] {
	const out = [...arr];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** Pick `count` distinct random questions from the bank. */
export function pickQuestions(count: number): TriviaQuestion[] {
	return shuffle(QUESTION_BANK).slice(0, Math.min(count, QUESTION_BANK.length));
}
