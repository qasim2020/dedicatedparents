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
