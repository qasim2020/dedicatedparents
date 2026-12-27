let myFuncs = {

    validateEmail: function(mail) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail);
    }, 

    verifyEmail: function(e) {

        // validate form
        // send verify email
        // after verification - send a welcome email

        let test = true;

        $(e.target).closest("form").find(".error").remove();

        const email = $("#email").val().trim();

        if (!(myFuncs.validateEmail(email))) {
            return $(e.target).html("Invalid Email");
        };

        $(e.target).closest("form").find("input").each( (key, val) => {
            let check = $(val).val().trim();
            if (check.length == 0) {
                test = false;
            }
        });

        if (!(test)) {
            $(e.target).html("Missing fields!");
            return;
        }

        $(e.target).html("Sending...");

        let data = {
            firstName: $("#name").val(), 
            lastName: $("#last-name").val(), 
            email: email
        };

        $.ajax({
            url: `/subscribe`, 
            data: data, 
            method: "POST", 
            success: val => $(e.target).html("Check your inbox!")
        }).fail( err => {
            console.log(err);
            $(e.target).html("Error!");
            $(e.target).closest("fieldset").append($('<p class="error"></p>').text(err.responseText || "Something went wrong. Please try again."));
        });

    }, 

};

// events
$("form").on("submit", e => e.preventDefault() );
$("#send-button").on("click", myFuncs.verifyEmail );

// Running text in the "Our updates" banner on the homepage
const startNoticeBar = () => {
    const track = document.querySelector(".notice-track");
    if (!track || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const PIXELS_PER_SECOND = 70;
    const list = track.querySelector(".notice-list");
    let repeats = 0;

    // The track holds two equal halves and moves by one half. Each half repeats the list
    // until it is at least as wide as the bar, so there is never an empty gap.
    const fillTrack = () => {
        if (!list.offsetWidth) return; // Closed by the visitor
        const needed = Math.ceil(track.parentElement.offsetWidth / list.offsetWidth);
        track.style.animationDuration = `${needed * list.offsetWidth / PIXELS_PER_SECOND}s`;
        if (needed === repeats) return;

        repeats = needed;
        while (list.nextElementSibling) list.nextElementSibling.remove();
        for (let i = 1; i < repeats * 2; i++) {
            const copy = list.cloneNode(true);
            copy.setAttribute("aria-hidden", "true");
            copy.querySelectorAll("a").forEach( link => link.tabIndex = -1 );
            track.appendChild(copy);
        }
    };
    fillTrack();
    track.classList.add("is-running");
    $(window).on("load resize", fillTrack);
};
startNoticeBar();
