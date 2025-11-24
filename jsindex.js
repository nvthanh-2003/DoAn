const STORAGE_KEYS = {
    BOOKS: 'simple_books_v2',
    CIRCULATION: 'simple_circulation_v2'
};
let books = [];
let circulation = [];

const generateId = () => Date.now().toString() + Math.floor(Math.random() * 1000);

const showMessage = (message, isError = false) => {
    const messageArea = document.getElementById('message-area');
    messageArea.textContent = message;
    if (isError) {
        messageArea.className = 'text-center text-sm font-medium p-3 rounded-lg mb-6 block bg-red-100 text-red-700 transition duration-300';
    } else {
        messageArea.className = 'text-center text-sm font-medium p-3 rounded-lg mb-6 block bg-green-100 text-green-700 transition duration-300';
    }
    messageArea.classList.remove('hidden');
    setTimeout(() => {
        messageArea.classList.add('hidden');
    }, 4000);
};

window.showModal = (id) => {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0', 'scale-95');
        }, 10);
    }
};

window.hideModal = (id) => {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.add('opacity-0', 'scale-95');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }
};

const loadData = () => {
    try {
        const storedBooks = localStorage.getItem(STORAGE_KEYS.BOOKS);
        const storedCirculation = localStorage.getItem(STORAGE_KEYS.CIRCULATION);

        books = storedBooks ? JSON.parse(storedBooks) : [];
        circulation = storedCirculation ? JSON.parse(storedCirculation) : [];

        console.log("Dữ liệu được tải.");
    } catch (error) {
        console.error("Lỗi khi tải dữ liệu:", error);
    }
};

const saveData = () => {
    try {
        localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books));
        localStorage.setItem(STORAGE_KEYS.CIRCULATION, JSON.stringify(circulation));
        console.log("Dữ liệu được lưu.");
        renderBooks();
    } catch (error) {
        console.error("Lỗi khi lưu dữ liệu:", error);
        showMessage("Lỗi: Không thể lưu dữ liệu (Local Storage đầy?)", true);
    }
};

const renderBooks = () => {
    const booksList = document.getElementById('books-list');
    booksList.innerHTML = '';
    document.getElementById('book-count').textContent = books.length;

    if (books.length === 0) {
        document.getElementById('empty-message').classList.remove('hidden');
        return;
    }
    document.getElementById('empty-message').classList.add('hidden');

    const sortedBooks = [...books].sort((a, b) => a.title.localeCompare(b.title, 'vi'));

    sortedBooks.forEach(book => {
        const borrowedCount = circulation.filter(c => c.bookId === book.id && c.status === 'borrowed').length;
        const availableCount = book.copies - borrowedCount;

        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50 transition duration-150';
        row.innerHTML = `
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${book.title}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${book.author}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-center">${book.copies}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-center font-bold ${availableCount > 0 ? 'text-green-600' : 'text-red-600'}">${availableCount}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-center font-medium text-blue-600">${borrowedCount}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-center text-sm font-medium space-x-2">
                        <button onclick="deleteBook('${book.id}', '${book.title}')" 
                                class="text-red-600 hover:text-red-900 transition duration-150 p-2 rounded-full hover:bg-red-50" 
                                title="Xóa sách">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                `;
        booksList.appendChild(row);
    });
};

const addBook = (e) => {
    e.preventDefault();
    const title = document.getElementById('add-book-title').value.trim();
    const author = document.getElementById('add-book-author').value.trim();
    const copies = parseInt(document.getElementById('add-book-copies').value, 10);

    if (isNaN(copies) || copies <= 0) {
        showMessage("Số lượng bản sao phải là một số nguyên dương.", true);
        return;
    }

    if (books.some(b => b.title === title && b.author === author)) {
        showMessage(`Sách "${title}" của ${author} đã tồn tại!`, true);
        return;
    }

    const newBook = {
        id: generateId(),
        title,
        author,
        copies,
    };

    books.push(newBook);
    saveData();

    document.getElementById('add-book-form').reset();
    hideModal('add-book-modal');
    showMessage(`Đã thêm sách "${title}" thành công.`);
};

window.deleteBook = (bookId, title) => {
    const borrowedCount = circulation.filter(c => c.bookId === bookId && c.status === 'borrowed').length;

    if (borrowedCount > 0) {
        showMessage(`Không thể xóa sách "${title}" vì đang có ${borrowedCount} bản sao được mượn.`, true);
        return;
    }

    if (confirm(`Bạn có chắc chắn muốn xóa sách "${title}" không? Thao tác này sẽ xóa vĩnh viễn và lịch sử lưu thông liên quan.`)) {
        books = books.filter(book => book.id !== bookId);
        circulation = circulation.filter(c => c.bookId !== bookId); // Xóa lịch sử lưu thông của sách này
        saveData();
        showMessage(`Đã xóa sách "${title}" khỏi kho.`, true);
    }
};

const handleCirculation = (e) => {
    e.preventDefault();
    const action = document.getElementById('circ-action').value;
    const bookIdentifier = document.getElementById('book-id').value.trim();
    const memberName = document.getElementById('member-name').value.trim();

    const book = books.find(b => b.id === bookIdentifier || b.title.toLowerCase() === bookIdentifier.toLowerCase());

    if (!book) {
        showMessage(`Không tìm thấy sách với ID/Tên: ${bookIdentifier}. Vui lòng nhập ID chính xác hoặc tên đầy đủ.`, true);
        return;
    }

    if (action === 'borrow') {
        try {
            borrowBook(book, memberName);
        } catch (error) {
            showMessage(error.message, true);
        }
    } else if (action === 'return') {
        try {
            returnBook(book, memberName);
        } catch (error) {
            showMessage(error.message, true);
        }
    }
    document.getElementById('circulation-form').reset();
};

const borrowBook = (book, memberName) => {
    const borrowedCount = circulation.filter(c => c.bookId === book.id && c.status === 'borrowed').length;
    const available = book.copies - borrowedCount;

    if (available <= 0) {
        throw new Error(`Sách "${book.title}" hiện đã hết bản sao sẵn có.`);
    }

    const newCircRecord = {
        id: generateId(),
        bookId: book.id,
        memberName: memberName,
        borrowDate: new Date().toISOString(),
        status: 'borrowed'
    };

    circulation.push(newCircRecord);
    saveData();
    showMessage(`Cho mượn sách "${book.title}" cho "${memberName}" thành công!`);
};

const returnBook = (book, memberName) => {
    const circRecord = circulation.find(
        c => c.bookId === book.id && c.memberName.toLowerCase() === memberName.toLowerCase() && c.status === 'borrowed'
    );

    if (!circRecord) {
        throw new Error(`Không tìm thấy hồ sơ sách "${book.title}" đang mượn bởi "${memberName}".`);
    }

    circRecord.status = 'returned';
    circRecord.returnDate = new Date().toISOString();

    saveData();
    showMessage(`Đã trả sách "${book.title}" của "${memberName}" thành công.`);
};

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    renderBooks();

    document.getElementById('add-book-form').addEventListener('submit', addBook);
    document.getElementById('circulation-form').addEventListener('submit', handleCirculation);
});