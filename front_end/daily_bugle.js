//js for changing what the user can view if they are
    //anonymous, reader, or author
    const endpoints = {
        "ads": "/ads/",
        "ads_random": "/ads/random",
        "ads_impression": "/ads/impression",
        "ads_click": "/ads/click",
        "articles": "/articles/",
        "comments": "/comments/",
        "users": "/users/",
        "users_login": "/users/login",
        "users_register": "/users/register"
    };

    //get headline article from back end
    // function loadHeadlineArticle() {
    //     //dummy headline for now
    //     //replace with fetch from back end later
    //     const headlineArticle = {
    //         title: "Exclusive: New Developments in City Council",
    //         content: "The city council has announced new measures to improve public transportation...",
    //         img: "/images/jeff.png"
    //     };
    //     document.getElementById("headline_title").textContent = headlineArticle.title;
    //     document.getElementById("headline_content").textContent = headlineArticle.content;
    //     document.getElementById("headline_img").innerHTML = `<img src="${headlineArticle.img}" alt="Headline Image" width="200">`;
    // }

    //get all articles then display them
// ...existing code...

//get all articles then display them
function loadArticles(search = '') {
    const articleList = document.getElementById("articleList");
    articleList.innerHTML = "Loading...";

    // Build query string for server-side search
    let url = endpoints["articles"];
    const params = new URLSearchParams();
    
    if (search && search.search) {
        params.append('search', search.search);
    }
    
    if (params.toString()) {
        url += '?' + params.toString();
    }

    fetch(url)
        .then(response => response.json())
        .then(articles => {
            console.log("Articles data received:", articles);
            
            // Check for error response
            if (articles.error) {
                articleList.innerHTML = "Error: " + articles.error;
                return;
            }
            
            articleList.innerHTML = ""; // Clear the loading message
            
            if(articles.length === 0){
                articleList.innerHTML = "No articles available."
                return;
            }

            //sort by publish date (if not already sorted by server)
            const sortedArticles = [...articles].sort((a,b) =>
                new Date(b.createdAt) - new Date(a.createdAt));

            //take first article as headline
            const headlineArticle = sortedArticles[0];
            document.getElementById("headline_article").href = `article_reader.html?articleId=${headlineArticle._id}`;
            document.getElementById("headline_title").textContent = headlineArticle.headline;
            document.getElementById("headline_teaser").textContent = headlineArticle.teaser;
            document.getElementById("headline_img").innerHTML = `<img src="${headlineArticle.imgUrl}" alt="Headline Image" width="200">`;
            // Display categories
            const headlineCategories = document.getElementById("headline_categories");
            if(headlineArticle.categories && headlineArticle.categories.length > 0) {
                headlineCategories.textContent = `Categories: ${headlineArticle.categories.join(', ')}`;
            } else {
                headlineCategories.textContent = "No categories";
            }
            // Display date
            const headlineDate = document.getElementById("headline_date");
            const dateObj = new Date(headlineArticle.createdAt);
            headlineDate.append(dateObj.toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            }));

            // Render remaining articles (skip headline)
            sortedArticles.slice(1).forEach(article => {
                const articleContainer = document.createElement("div");
                articleContainer.style.marginBottom = "15px";

                const articleLink = document.createElement("a");
                articleLink.href = `article_reader.html?articleId=${article._id}`;
                articleLink.textContent = article.headline;
                articleLink.style.display = "block";

                 const categoriesDiv = document.createElement("div");
                categoriesDiv.style.fontSize = "0.9em";
                categoriesDiv.style.color = "#666";
                categoriesDiv.style.marginTop = "5px";
                
                if(article.categories && article.categories.length > 0) {
                    categoriesDiv.textContent = `Categories: ${article.categories.join(', ')}`;
                } else {
                    categoriesDiv.textContent = "No categories";
                }
                
                articleContainer.appendChild(articleLink);
                articleContainer.appendChild(categoriesDiv);
                articleList.appendChild(articleContainer);
            });
        })
        .catch(error => {
            console.error("Error fetching articles:", error);
            articleList.innerHTML = "Error loading articles";
        });
}


// Called by the search UI
function searchArticles() {
    const searchValue = document.getElementById('article_search').value || '';
    loadArticles({ search: searchValue });
}

function clearSearch() {
    document.getElementById('article_search').value = '';
    //document.getElementById('category_filter').value = '';
    loadArticles();
}

// ...existing code...

    function loadAds() {
        // Placeholder for loading ads
        const adsList = document.getElementById("adsList");
        adsList.innerHTML = "";
        // adsList.innerHTML = `<div> <img src="/images/jeff.png" alt="Headline Image" width="200"> </div>`;
        // adsList.innerHTML = `<div> <img src="/images/jeff.png" alt="Headline Image" width="200"> </div>`;
        // adsList.innerHTML += `<div> <img src="/images/jeff.png" alt="Headline Image" width="200"> </div>`;
        // adsList.innerHTML += `<div> <img src="/images/jeff.png" alt="Headline Image" width="200"> </div>`;
        
        // Get userId from localStorage
        const userId = localStorage.getItem('userId');
        
        const ad = fetch(endpoints["ads_random"])
            .then(response => response.json())
            .then(data => {
                console.log("Ad data received:", data);
                if(data && data._id){
                // Create clickable ad container
                const adContainer = document.createElement('div');
                adContainer.innerHTML = `<img src="${data.imgUrl}" alt="Ad Image" width="200">`;
                //record impression
                fetch(endpoints["ads_impression"], {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ 
                        adId: data._id,
                        userId: userId
                     })
                });

                //add click event to record clicks
                adContainer.addEventListener('click', () => {
                    fetch(endpoints["ads_click"], {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ 
                            adId: data._id,
                            userId: userId 
                        })
                    });

                });
                adContainer.style.cursor = 'pointer';
                adsList.appendChild(adContainer);
                }
            })
            .catch(error => {
                console.error("Error fetching ad:", error);
            });
    }

async function loadArticleDetails(articleId) {
    try {
        // First, fetch the article
        const articleResponse = await fetch(endpoints["articles"] + "?articleId=" + articleId);
        const data = await articleResponse.json();
        
        console.log("Article data received:", data);
        document.getElementById("article_title").textContent = data.headline;
        document.getElementById("article_content").textContent = data.story;
        document.getElementById("article_img").innerHTML = `<img src="${data.imgUrl}" alt="Article Image" width="200">`;
        
        // Display categories
        const categoriesContainer = document.getElementById("article_categories");
        if(data.categories && data.categories.length > 0) {
            categoriesContainer.textContent = `Categories: ${data.categories.join(', ')}`;
        } else {
            categoriesContainer.textContent = "No categories";
        }
        
        // Display pub date
        const pubDate = document.getElementById("article_pub_date");
        const dateObj = new Date(data.createdAt);
        pubDate.append(dateObj.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        }));
        
        // Display edit date
        const editDate = document.getElementById("article_edit_date");
        const dateObj2 = new Date(data.editedAt);
        editDate.append(dateObj2.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        }));

        // Now fetch the author info using the authorId from the article
        const authorResponse = await fetch(endpoints["users"] + "?userId=" + data.authorId);
        const authorData = await authorResponse.json();
        console.log("Author data received:", authorData);
        
        const authorUsername = authorData.username ?? "Unknown Author";
        document.getElementById("article_author").textContent = `By: ${authorUsername}`;
        
    } catch (error) {
        console.error("Error fetching article details:", error);
        document.getElementById("article_author").textContent = "By: Unknown Author";
    }
}


        function loadArticleComments(articleId) {
            // Placeholder for loading comments functionality for authors
            // This could include fetching comments from the back end
            // and displaying them, as well as options to moderate comments
            const commentsSection = document.getElementById("commentsList");
            // const comments = [
            //     { user: "Reader1", text: "Great article!" },
            //     { user: "Reader2", text: "I found this very informative." },
            //     { user: "Reader3", text: "Looking forward to more updates." }
            // ];
            // Add this before the fetch call
            console.log("Fetching comments for article:", articleId);

            const comments = fetch(endpoints["comments"] + "?articleId=" + articleId)
                .then(response => response.json())
                .then(comments => {
                    console.log("Comment data received:", comments);
                    commentsSection.innerHTML = ""; // Clear the loading message
                    // Check if we received an error
                    if (comments.error) {
                        commentsSection.innerHTML = `Error: ${comments.error}`;
                        return;
                    }
                    // Check if we have comments to display
                    if (Array.isArray(comments) && comments.length > 0) {
                        comments.forEach(async comment => {
                            // Now fetch the author info using the authorId from the comment
                            const authorResponse = await fetch(endpoints["users"] + "?userId=" + comment.authorId);
                            const authorData = await authorResponse.json();
                            console.log("Author data received:", authorData);

                            const commentDiv = document.createElement("div");
                            commentDiv.classList.add('comment');
                            commentDiv.innerHTML = `
                                <strong>${authorData.username}:</strong> 
                                <span>${comment.comment}</span>
                                <small>(${new Date(comment.createdAt).toLocaleString()})</small>
                            `;
                            commentsSection.appendChild(commentDiv);
                        });
                    } else {
                        commentsSection.innerHTML = "No comments yet";
                    }
                })
                .catch(error => {
                    console.error("Error fetching comments:", error);
                    commentsSection.innerHTML = "Error loading articles";
                });
        }

function checkAuthStatus() {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const userRole = localStorage.getItem('userRole');
    const username = localStorage.getItem('username');
    const userId = localStorage.getItem("userId")
    
    updateLoginButton(isLoggedIn);
    updateUserDisplay(username);
    return { isLoggedIn, userRole, username, userId };
}

function updateLoginButton(isLoggedIn) {
    const loginButton = document.querySelector('header button');
    if (isLoggedIn) {
        loginButton.textContent = 'Logout';
        loginButton.onclick = logout;
    } else {
        loginButton.textContent = 'Login';
        loginButton.onclick = null;
    }
}

function updateUserDisplay(username) {
    const userDisplay = document.getElementById('username_display');
    if (userDisplay) {
        userDisplay.textContent = username || 'Anonymous';
    }
}

function logout() {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userRole');
    localStorage.removeItem('username');
    localStorage.removeItem('userId');
    window.location.href = 'index.html';
}
