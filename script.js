    let users = {
      "admin": {
        password: "admin123",
        isAdmin: true,
        issuedBooks: []
      }
    };
    
    let books = [
      { id: "B101", title: "The Alchemist", author: "Paulo Coelho", isIssued: false },
      { id: "B102", title: "Atomic Habits", author: "James Clear", isIssued: false },
      { id: "B103", title: "1984", author: "George Orwell", isIssued: false },
      { id: "B104", title: "To Kill a Mockingbird", author: "Harper Lee", isIssued: false },
      { id: "B105", title: "The Great Gatsby", author: "F. Scott Fitzgerald", isIssued: false }
    ];
    
    let currentUser = null;
    const BASE_FINE = 100;
    const DAILY_FINE_INCREMENT = 50;

    function showSignup() {
      document.getElementById('loginForm').classList.add('hidden');
      document.getElementById('signupForm').classList.remove('hidden');
      document.getElementById('signupUsername').focus();
    }

    function showLogin() {
      document.getElementById('signupForm').classList.add('hidden');
      document.getElementById('loginForm').classList.remove('hidden');
      document.getElementById('loginUsername').focus();
    }

    function signup() {
      const user = document.getElementById('signupUsername').value.trim();
      const pass = document.getElementById('signupPassword').value.trim();
      
      if (!user || !pass) {
        alert("Please fill in all fields");
        return;
      }
      
      if (users[user]) {
        alert("User already exists");
      } else {
        users[user] = { 
          password: pass, 
          issuedBooks: [],
          joinDate: new Date()
        };
        alert("Signup successful");
        showLogin();
        document.getElementById('loginUsername').value = user;
        document.getElementById('loginPassword').focus();
      }
    }

    function login() {
      const user = document.getElementById('loginUsername').value.trim();
      const pass = document.getElementById('loginPassword').value.trim();
      const role = document.getElementById('role').value;

      if (role === 'admin') {
        if (user === 'admin' && pass === users.admin.password) {
          currentUser = 'admin';
          document.getElementById('loginForm').classList.add('hidden');
          document.getElementById('adminDashboard').classList.remove('hidden');
          updateAdminDashboard();
          return;
        } else {
          alert("Invalid admin credentials");
          return;
        }
      }

      if (users[user] && users[user].password === pass) {
        currentUser = user;
        document.getElementById('loginForm').classList.add('hidden');
        document.getElementById('userDashboard').classList.remove('hidden');
        document.getElementById('userGreeting').textContent = user;
        showIssuedBooks('userBooks');
      } else {
        alert("Invalid credentials");
      }
    }

    function logout() {
      currentUser = null;
      // Hide all sections except login
      document.getElementById('userDashboard').classList.add('hidden');
      document.getElementById('adminDashboard').classList.add('hidden');
      document.getElementById('signupForm').classList.add('hidden');
      document.getElementById('loginForm').classList.remove('hidden');
      
      // Clear form fields
      document.getElementById('loginUsername').value = '';
      document.getElementById('loginPassword').value = '';
      document.getElementById('signupUsername').value = '';
      document.getElementById('signupPassword').value = '';
    }

    function showCatalog(isAdmin = false) {
      document.getElementById(isAdmin ? 'adminDashboard' : 'userDashboard').classList.add('hidden');
      
      // Create a temporary catalog container
      const catalogHTML = `
        <div class="container">
          <div class="dashboard-header">
            <h3>Book Catalog</h3>
            <button class="secondary" onclick="hideCatalog(${isAdmin})">Back</button>
          </div>
          <div id="catalogList" class="book-list"></div>
        </div>`;
      
      document.body.insertAdjacentHTML('beforeend', catalogHTML);
      
      let catalogListHTML = '';
      books.forEach(book => {
        catalogListHTML += `
          <div class="book-item">
            <div class="book-info">
              <div class="book-title">${book.title}</div>
              <div class="book-author">by ${book.author}</div>
            </div>
            <div>
              ${book.isIssued 
                ? `<span class="status-badge status-issued">Issued</span>` 
                : `<span class="status-badge status-available">Available</span>
                   <button onclick="issueBook('${book.id}', ${isAdmin})" class="secondary" style="margin-top: 5px; width: auto;">
                     ${isAdmin ? 'Issue as Admin' : 'Borrow'}
                   </button>`
              }
            </div>
          </div>`;
      });
      document.getElementById('catalogList').innerHTML = catalogListHTML;
    }

    function hideCatalog(isAdmin = false) {
      // Remove the temporary catalog container
      const catalogContainer = document.querySelector('.container:last-child');
      if (catalogContainer) {
        catalogContainer.remove();
      }
      
      // Show the appropriate dashboard
      if (isAdmin) {
        document.getElementById('adminDashboard').classList.remove('hidden');
        updateAdminDashboard();
      } else {
        document.getElementById('userDashboard').classList.remove('hidden');
        showIssuedBooks('userBooks');
      }
    }

    function issueBook(bookId, isAdmin = false) {
      const book = books.find(b => b.id === bookId);
      if (book && !book.isIssued) {
        book.isIssued = true;
        if (isAdmin) {
          alert("Book issued by admin.");
        } else {
          users[currentUser].issuedBooks.push({ 
            bookId, 
            issueDate: new Date(), 
            dueDate: getDueDate(),
            returned: false
          });
        }
        
        // Update the catalog display
        const catalogList = document.getElementById('catalogList');
        if (catalogList) {
          const bookElement = Array.from(catalogList.children).find(el => 
            el.textContent.includes(book.title)
          );
          if (bookElement) {
            bookElement.querySelector('.status-badge').className = 'status-badge status-issued';
            bookElement.querySelector('button').remove();
          }
        }
        
        // Update the admin dashboard if needed
        if (isAdmin) {
          updateAdminDashboard();
        } else {
          showIssuedBooks('userBooks');
        }
      }
    }

    function calculateFine(dueDate) {
      const today = new Date();
      const due = new Date(dueDate);
      if (today <= due) return 0;
      
      const diffTime = today - due;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return BASE_FINE + (diffDays * DAILY_FINE_INCREMENT);
    }

    function calculateAllFines() {
      let totalFines = 0;
      let fineDetails = "";
      
      for (const username in users) {
        if (username === 'admin') continue;
        
        const user = users[username];
        user.issuedBooks.forEach(issue => {
          if (!issue.returned) {
            const fine = calculateFine(issue.dueDate);
            if (fine > 0) {
              totalFines += fine;
              fineDetails += `${username} owes ₹${fine} for ${books.find(b => b.id === issue.bookId).title}\n`;
            }
          }
        });
      }
      
      if (totalFines === 0) {
        alert("No fines to calculate - all books are returned or not overdue");
      } else {
        alert(`Total fines due: ₹${totalFines}\n\n${fineDetails}`);
      }
    }

    function updateAdminDashboard() {
      let output = '';
      let hasIssuedBooks = false;
      
      // Collect all issued books from all users
      for (const username in users) {
        if (username === 'admin') continue;
        
        const user = users[username];
        if (user.issuedBooks.length > 0) {
          hasIssuedBooks = true;
          
          output += `<div class="user-item">
            <div class="user-name">${username}</div>
            <div class="book-list">`;
            
          user.issuedBooks.forEach(issue => {
            if (!issue.returned) {
              const book = books.find(b => b.id === issue.bookId);
              const dueDate = new Date(issue.dueDate);
              const today = new Date();
              const isOverdue = dueDate < today;
              const fine = isOverdue ? calculateFine(issue.dueDate) : 0;
              
              output += `
                <div class="book-item">
                  <div class="book-info">
                    <div class="book-title">${book.title}</div>
                    <div class="book-author">by ${book.author}</div>
                    <div class="due-date">Due: ${dueDate.toDateString()}</div>
                  </div>
                  <div>
                    ${isOverdue 
                      ? `<div>
                           <span class="status-badge status-overdue">Overdue</span>
                           <div class="fine-amount">Fine: ₹${fine}</div>
                         </div>`
                      : '<span class="status-badge status-issued">Issued</span>'}
                  </div>
                </div>`;
            }
          });
          
          output += `</div></div>`;
        }
      }
      
      if (!hasIssuedBooks) {
        output = '<div class="book-item">No books are currently issued.</div>';
      }
      
      document.getElementById('adminBooks').innerHTML = output;
    }

    function showIssuedBooks(containerId) {
      let output = '';
      const userBooks = users[currentUser].issuedBooks;
      
      if (userBooks.length === 0) {
        output = '<div class="book-item">You have no books issued currently.</div>';
      } else {
        userBooks.forEach(rec => {
          if (!rec.returned) {
            const book = books.find(b => b.id === rec.bookId);
            const dueDate = new Date(rec.dueDate);
            const today = new Date();
            const isOverdue = dueDate < today;
            const fine = isOverdue ? calculateFine(rec.dueDate) : 0;
            
            output += `
              <div class="book-item">
                <div class="book-info">
                  <div class="book-title">${book.title}</div>
                  <div class="book-author">by ${book.author}</div>
                </div>
                <div>
                  <div>Due: ${dueDate.toDateString()}</div>
                  ${isOverdue 
                    ? `<div>
                         <span class="status-badge status-overdue">Overdue</span>
                         <div class="fine-amount">Fine: ₹${fine}</div>
                       </div>`
                    : ''}
                </div>
              </div>`;
          }
        });
      }
      
      document.getElementById(containerId).innerHTML = output;
    }

    function getDueDate() {
      const due = new Date();
      due.setDate(due.getDate() + 14);
      return due;
    }