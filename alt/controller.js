// ==== jam ====
$(function () {
    function updateClock() {
        const now = new Date();

        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');

        $('#digitalClock').html(
            hours + '<span class="blink">:</span>' + minutes
        );
    }

    updateClock();
    setInterval(updateClock, 1000);
});

// ===== tanggal masehi =====
$(function () {
    const hari = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const bulan = [
        'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
        'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
    ];

    function updateDate() {
        const now = new Date();

        const namaHari = hari[now.getDay()];
        const tanggal = String(now.getDate()).padStart(2, '0');
        const namaBulan = bulan[now.getMonth()];

        $('.forecast-date').text(
            `${namaHari}, ${tanggal} ${namaBulan}`
        );
    }

    updateDate();
});

// ==== tanggal hjiriah ====
$(document).ready(function() {

    loadKoreksiRukyah()

        .then(function() {

            const tanggal =
                moment().format("YYYY-MM-DD");


            const hasil =
                convertToHijriWithRukyah(
                    tanggal
                );


            $("#tanggalHijriah").text(
                formatOutputHijri(hasil)
            );

        });

});

// ==== background =====
   function updateTimeTheme(currentHour) {
  // Mengambil elemen dengan kelas .weather-card menggunakan jQuery
  const $weatherCard = $('.weather-card');

  // Menghapus kelas tema waktu sebelumnya[span_1](start_span)[span_1](end_span)
  $weatherCard.removeClass('bg-imsak bg-subuh bg-sunrise bg-duha bg-zuhur bg-asar bg-magrib bg-isya');

  // Menambahkan kelas sesuai rentang waktu
  if (currentHour >= 4 && currentHour < 4.5) {
    $weatherCard.addClass('bg-imsak');
  } else if (currentHour >= 4.5 && currentHour < 5.75) {
    $weatherCard.addClass('bg-subuh');
  } else if (currentHour >= 5.75 && currentHour < 6.5) {
    $weatherCard.addClass('bg-sunrise');
  } else if (currentHour >= 6.5 && currentHour < 11.5) {
    $weatherCard.addClass('bg-duha');
  } else if (currentHour >= 11.5 && currentHour < 15) {
    $weatherCard.addClass('bg-zuhur');
  } else if (currentHour >= 15 && currentHour < 17.75) {
    $weatherCard.addClass('bg-asar');
  } else if (currentHour >= 17.75 && currentHour < 19) {
    $weatherCard.addClass('bg-magrib');
  }
  else if (currentHour >= 19 && currentHour < 19.5) {
    $weatherCard.addClass('bg-magrib');
  } 
  else {
    $weatherCard.addClass('bg-selesai');
  }
}

$(document).ready(function () {

  function checkAndUpdateTheme() {
    const now = new Date();
    const currentHour = now.getHours() + (now.getMinutes() / 60);
    updateTimeTheme(currentHour);
  }

  // Jalankan langsung saat halaman dimuat
  checkAndUpdateTheme();

  // Perbarui tema otomatis setiap 60 detik (60000 ms)
  setInterval(checkAndUpdateTheme, 3600000);

});


// ==== jadwal sholat =====
function renderJadwal() {

    // Jika jadwal tidak ditemukan
    if (!statusJadwal) {

        $("#jadwalSholat").html(`
            <div class="text-center text-white">
                Jadwal sholat hari ini tidak ditemukan.
            </div>
        `);

        return;
    }


    // Jika jadwal ditemukan
    $("#jadwalSholat").empty();

    Object.entries(jadwal).forEach(([namaSholat, waktu]) => {

        $("#jadwalSholat").append(`
            <div class="text-center ${namaSholat} footer-item">
                <span class="text-white capitalize-words">
                    ${namaSholat}
                </span>

                <span class="forecast-icon text-white fw-bold">
                    ${waktu}
                </span>
            </div>
        `);

    });
}

// ==== ICON ====
setTimeout(function() {

    const prayerText = $('#Nextprayer').text().trim().toLowerCase();

    $('.footer-item').removeClass('active');

    $('.footer-item.' + prayerText).addClass('active');

    const statusSholat = $('#statusSholat').text().trim().toLowerCase();

        let step = "";

        if (statusSholat.startsWith("azan dalam waktu")) {
            step = "adzan dalam waktu";

        } else if (statusSholat.startsWith("adzan ")) {
            step = "adzan";

        } else if (statusSholat.startsWith("menuju iqomah ")) {
            step = "iqomah";

        } else if (statusSholat.startsWith("sholat ") && statusSholat.endsWith(" berjamaah")) {
            step = "jamaah";

        } else if (statusSholat.includes("khutbah dan sholat jum'at sedang berlangsung")) {
            step = "sholat jumat";
        }

        updateIconKeterangan(step);


}, 1000);


function updateIconKeterangan(step) {
    const icon = [
                      {
                        "status": "iqomah",
                        "src": "https://lh3.googleusercontent.com/d/1bYPNHAK5BbdxUaq-rwRY0CQOKfXimn9h=w800?authuser=1"
                      },
                      {
                        "status": "jamaah",
                        "src": "https://lh3.googleusercontent.com/d/1ImnQSsRrKFRjo4VN708lwEaZJKueRazl=w800?authuser=1"
                      },
                      {
                        "status": "adzan",
                        "src": "https://png.pngtree.com/png-clipart/20230316/ourmid/pngtree-muslim-caps-call-to-prayer-in-front-of-the-mic-png-image_6652219.png"
                      },
                      {
                        "status": "adzan dalam waktu",
                        "src": "https://lh3.googleusercontent.com/d/1pBWlBAhdX2lOSwgT6ivJazJTw_kD-ciC=w800?authuser=1"
                      },
                      {
                        "status": "sholat jumat",
                        "src": "https://lh3.googleusercontent.com/d/1ACEs1pqksBtOHRCzKcNdrwlLjRIiihfw=w800?authuser=1"
                      }
                    ];

    const foundIcon = icon.find(item => item.status === step);

    if (foundIcon) {
        $("#icon-keterangan")
            .show()
            .attr("src", foundIcon.src);
    }
}