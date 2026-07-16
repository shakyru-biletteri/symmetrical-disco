document.addEventListener("DOMContentLoaded", function() {
    const config = INVITATION_CONFIG;
    
    // Элементтерге файлдарды байлау
    document.getElementById("envelopeImg").src = config.envelopeImage;
    document.querySelector("#promoVideo source").src = config.mainVideo;
    document.getElementById("imgSection1").src = config.image1;
    document.getElementById("imgSection2").src = config.image2;
    document.getElementById("interactiveZone").style.backgroundImage = `url('${config.blankBg}')`;

    // URL-ден қонақ атын оқу
    const urlParams = new URLSearchParams(window.location.search);
    const guestParam = urlParams.get('guest');
    const guestContainer = document.querySelector(".guest-overlay-box");

    if (guestParam) {
        const cleanName = guestParam.replace(/\+/g, ' ');
        guestContainer.innerHTML = `<div class="guest-name-line">${cleanName}</div>`;
    } else {
        guestContainer.innerHTML = `<div class="guest-name-line">қонақтар!</div>`;
    }

    // Формаларға есімдерді автоматты түрде қою
    const rsvpNameInput = document.getElementById('rsvpName');
    const wishNameInput = document.getElementById('wishName');
    if (guestParam) {
        const cleanName = guestParam.replace(/\+/g, ' ');
        if (rsvpNameInput) rsvpNameInput.value = cleanName;
        if (wishNameInput) wishNameInput.value = cleanName;
    } else {
        if (rsvpNameInput) rsvpNameInput.value = "Қонақтар";
        if (wishNameInput) wishNameInput.value = "Қонақтар";
    }

    // Конвертті ашу анимациясы
    document.getElementById("envelopeOverlay").onclick = function() {
        this.style.transition = "opacity 0.8s ease, transform 0.8s ease";
        this.style.opacity = "0";
        this.style.transform = "scale(0.95)";
        
        setTimeout(() => {
            this.classList.add("hidden");
            document.getElementById("mainContent").classList.remove("hidden");
            document.getElementById("musicBtn").classList.remove("hidden");
            
            const video = document.getElementById("promoVideo");
            video.load();
            video.play();
            
            const audio = document.getElementById("bgMusic");
            audio.src = config.musicUrl;
            audio.play().then(() => {
                document.getElementById("musicBtn").classList.add("playing");
            }).catch(e => console.log("Музыка блокталды"));
        }, 800);
    };

    // Музыка батырмасы
    document.getElementById("musicBtn").onclick = function() {
        const audio = document.getElementById("bgMusic");
        if (audio.paused) {
            audio.play();
            this.classList.add("playing");
        } else {
            audio.pause();
            this.classList.remove("playing");
        }
    };

    // Таймер логикасы
    const targetTime = new Date(config.weddingDate).getTime();
    setInterval(function() {
        const now = new Date().getTime();
        const diff = targetTime - now;
        if (diff < 0) return;

        document.getElementById("days").innerText = String(Math.floor(diff / (1000 * 60 * 60 * 24))).padStart(2, '0');
        document.getElementById("hours").innerText = String(Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))).padStart(2, '0');
        document.getElementById("minutes").innerText = String(Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, '0');
        document.getElementById("seconds").innerText = String(Math.floor((diff % (1000 * 60)) / 1000)).padStart(2, '0');
    }, 1000);

    // RSVP жіберу
    document.getElementById("rsvpForm").onsubmit = function(e) {
        e.preventDefault();
        const data = {
            type: 'rsvp',
            name: document.getElementById("rsvpName").value,
            phone: document.getElementById("rsvpPhone").value,
            attendance: document.querySelector('input[name="attendance"]:checked').value
        };
        fetch(config.googleScriptUrl, { method: 'POST', mode: 'no-cors', body: JSON.stringify(data) });
        this.classList.add("hidden");
        document.getElementById("rsvpSuccess").classList.remove("hidden");
    };

    // Тілек жіберу
    document.getElementById("wishForm").onsubmit = function(e) {
        e.preventDefault();
        const data = {
            type: 'wish',
            name: document.getElementById("wishName").value,
            text: document.getElementById("wishText").value
        };
        fetch(config.googleScriptUrl, { method: 'POST', mode: 'no-cors', body: JSON.stringify(data) }).then(() => {
            alert("Ақ тілегіңіз қабылданды! Рақмет! ✨");
            document.getElementById("wishForm").reset();
            loadWishes(); 
        });
    };

    // Тілектерді жүктеу
    function loadWishes() {
        fetch(config.googleScriptUrl)
        .then(res => res.json())
        .then(wishes => {
            const track = document.getElementById("carouselTrack");
            if (!track) return;
            track.innerHTML = "";
            
            if (!wishes || wishes.length === 0) {
                track.innerHTML = '<div class="wish-item"><p>"Алғашқы ақ тілек қалдырушы сіз болыңыз!"</p></div>';
                return;
            }
            
            wishes.reverse().forEach(wish => {
                const div = document.createElement("div");
                div.className = "wish-item";
                div.innerHTML = `<p>"${wish.text}"</p><span>— ${wish.name}</span>`;
                track.appendChild(div);
            });
            
            initCarouselLogic();
        }).catch(err => console.log("Карусельді жүктеу қатесі"));
    }

    // ИНСТАГРАМ СТИЛІНДЕГІ КАРУСЕЛЬ БАСҚАРУ ЖҮЙЕСІ
    function initCarouselLogic() {
        const track = document.getElementById("carouselTrack");
        const dotsContainer = document.getElementById("carouselDots");
        const wrapper = document.querySelector(".carousel-scroll-wrapper");
        const prevBtn = document.getElementById("prevWishBtn");
        const nextBtn = document.getElementById("nextWishBtn");
        
        if (!track || !dotsContainer || !wrapper) return;
        
        const items = track.querySelectorAll(".wish-item");
        dotsContainer.innerHTML = ""; 
        
        if (items.length <= 1) {
            if(prevBtn) prevBtn.style.display = "none";
            if(nextBtn) nextBtn.style.display = "none";
            return;
        } else {
            if(prevBtn) prevBtn.style.display = "flex";
            if(nextBtn) nextBtn.style.display = "flex";
        }

        let currentIndex = 0;

        // Нүктелерді құру
        items.forEach((_, index) => {
            const dot = document.createElement("div");
            dot.classList.add("dot");
            if (index === 0) dot.classList.add("active");
            
            dot.addEventListener("click", () => {
                currentIndex = index;
                scrollToIndex(currentIndex);
            });
            dotsContainer.appendChild(dot);
        });

        function scrollToIndex(index) {
            const width = wrapper.clientWidth;
            wrapper.scrollTo({
                left: index * width,
                behavior: 'smooth'
            });
        }

        if (nextBtn) {
            nextBtn.onclick = function() {
                currentIndex = (currentIndex + 1) % items.length;
                scrollToIndex(currentIndex);
            };
        }

        if (prevBtn) {
            prevBtn.onclick = function() {
                currentIndex = (currentIndex - 1 + items.length) % items.length;
                scrollToIndex(currentIndex);
            };
        }

        wrapper.onscroll = function() {
            const width = wrapper.clientWidth;
            const scrollLeft = wrapper.scrollLeft;
            currentIndex = Math.round(scrollLeft / width);
            
            const dots = dotsContainer.querySelectorAll(".dot");
            dots.forEach((dot, index) => {
                if (index === currentIndex) {
                    dot.classList.add("active");
                } else {
                    dot.classList.remove("active");
                }
            });
        };
    }

    loadWishes();
});