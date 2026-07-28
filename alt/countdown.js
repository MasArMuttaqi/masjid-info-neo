// ============================================================ 
// GLOBAL 
// ============================================================
let jadwal = {};
let jeda = [];
let statusJadwal = false;
const today_date = new Date().toISOString().split("T")[0];

// ============================================================ 
// KONFIGURASI COUNTDOWN 
// ============================================================ 
const AZAN_DURASI = 2; // Durasi azan dalam menit 
const KHUTBAH_MULAI_SEBELUM = 10; // Khutbah dimulai 10 menit sebelum Zuhur 
const KHUTBAH_TOTAL = 90; // Total khutbah + sholat Jumat 
const COUNTDOWN_CACHE_KEY = "MASJID_COUNTDOWN_STATE"; 
// ============================================================ 
// STATUS GLOBAL 
// ============================================================ 
let countdownState = { mode: "waiting", prayer: null, startTime: null, endTime: null, isJumat: false }; 

// ============================================================ 
// AUDIO GLOBAL 
// ============================================================ 
let audioStartAzan; 
let audioEndIqomah; 
let audioUnlocked = false; 
// ============================================================ 
// INIT AUDIO 
// ============================================================ 
function initAudio() { 
    // Audio beep awal Adzan 
    if (!audioStartAzan) { 
        audioStartAzan = new Audio( "https://masarmuttaqi.github.io/masjid-info/src/audio/beep-alarm-366507.mp3" );
        audioStartAzan.preload = "auto"; 
    } 
    // Audio beep akhir Iqomah 
    if (!audioEndIqomah) { 
        audioEndIqomah = new Audio( "https://masarmuttaqi.github.io/masjid-info/src/audio/beep-alarm-366507.mp3" ); 
        audioEndIqomah.preload = "auto"; 
        } 
} 
// ============================================================ 
// UNLOCK AUDIO 
// ============================================================ 
function unlockAudio() { 
    if ( !audioStartAzan || !audioEndIqomah || audioUnlocked ) { return; } 
    // Unlock audio menggunakan audio Adzan 
    audioStartAzan.play() 
    .then(() => { 
        audioStartAzan.pause();
        audioStartAzan.currentTime = 0; 
        audioUnlocked = true; 
        // tlog( "🔓 Audio diizinkan autoplay." ); 
    }) 
    .catch(err => { 
        console.warn( "Gagal unlock audio:", err ); 
    }); 
} 
document.addEventListener( "click", unlockAudio, { once: true } ); 
document.addEventListener( "touchstart", unlockAudio, { once: true } ); 
window.addEventListener( "load", initAudio ); 
// ============================================================ 
// BEEP AWAL ADZAN 
// ============================================================ 
function playStartAzan() { 
    if ( !audioUnlocked || !audioStartAzan ) { 
        return; 
    } 
    audioStartAzan.currentTime = 0; 
    audioStartAzan.play() 
    .then(() => { 
        // tlog( "🔊 Beep awal Adzan" ); 
    })
    .catch(err => { 
        console.warn( "Gagal memutar beep awal Adzan:", err ); 
    }); 
} 
// ============================================================ 
// BEEP AKHIR IQOMAH 
// ============================================================ 
function playEndIqomah() { 
    if ( !audioUnlocked || !audioEndIqomah ) { 
        return; 
    } 
    audioEndIqomah.currentTime = 0; 
    audioEndIqomah.play() 
    .then(() => { 
        // tlog( "🔊 Beep akhir Iqomah" ); 
    }) 
    .catch(err => { 
        console.warn( "Gagal memutar beep akhir Iqomah:", err ); 
    }); 
}
// ============================================================ 
// LOAD JADWAL SHOLAT 
// ============================================================
fetch("https://masarmuttaqi.github.io/masjid-info/src/json/JadwalSholat.json")
    .then(response => response.json())
    .then(data => {
        dataHariIni = data.find(item => item.TANGGAL === today_date);


        statusJadwal = !!dataHariIni;


        // Jika data ditemukan
        if (dataHariIni) {

            const urutanSholat = [
                "IMSAK",
                "SUBUH",
                "TERBIT",
                "DUHA",
                "ZUHUR",
                "ASAR",
                "MAGRIB",
                "ISYA"
            ];


            // Mapping + lowercase
            jadwal = Object.fromEntries(
                urutanSholat
                    .filter(key => dataHariIni[key] !== undefined)
                    .map(key => [
                        key.toLowerCase(),
                        dataHariIni[key]
                    ])
            );

        }

        // console.log("Status jadwal:", statusJadwal);
        // console.log("Jadwal:", jadwal);

       
        renderJadwal();
        restoreCountdownState();
        updateCountdown();
        
    })
    .catch(err => { console.error( "Gagal mengambil jadwal sholat:", err ); });

// ============================================================ 
// URUTAN SHOLAT 
// ============================================================ 
function getPrayerTimes() { 
    const now = new Date(); 
    const order = [ ["imsak", "Imsak"], ["subuh", "Subuh"], ["terbit", "Terbit"], ["duha", "Dhuha"], ["zuhur", "Zuhur"], ["asar", "Asar"], ["magrib", "Magrib"], ["isya", "Isya"] ];

    if ( !jadwal || Object.keys(jadwal).length === 0 ) 
        { return []; } 

    return order 
        .map(([key, label]) => { 
            const waktu = jadwal[key]; 
            if (!waktu) { return null; } 

            const [h, m] = waktu.split(":"); 
            const d = new Date(now); d.setHours( Number(h), Number(m), 0, 0 ); 
            return { name: label, key: key, time: d }; }
        )

        .filter(Boolean); 
    } 
// ============================================================ 
// CURRENT PRAYER 
// ============================================================ 
function getCurrentPrayerTime() { 
    const now = new Date(); 
    const prayers = getPrayerTimes(); 

    for ( let i = prayers.length - 1; i >= 0; i-- ) { 
        if ( now >= prayers[i].time ) {
            return prayers[i]; 
        } 
    } 
    return null; 
} 
// ============================================================ 
// NEXT PRAYER 
// ============================================================ 
function getNextPrayerTime() { 
    const now = new Date(); 
    const prayers = getPrayerTimes(); 

    return prayers.find( p => now < p.time ) || null; 
} 
// ============================================================ 
// JEDA IQOMAH 
// ============================================================ 
function jedaIqomah(target) { 
    const hasil = jeda.find( item => item.jeda_iqomah === target ); 
    return hasil ? Number(hasil.menit) : 0; } 
// ============================================================ 
// DURASI JAMAAH 
// ============================================================ 
function durasiJamaah(target) { 
    const hasil = jeda.find( item => item.jeda_iqomah === target ); 
    return hasil ? Number(hasil.jamaah) : 0; 
}
// ============================================================ 
// CACHE COUNTDOWN 
// ============================================================ 
function saveCountdownState() { 
    const data = { ...countdownState, savedAt: Date.now(), date: today_date }; 
    localStorage.setItem( COUNTDOWN_CACHE_KEY, JSON.stringify(data) ); 
} 
// ============================================================ 
// RESTORE CACHE 
// ============================================================ 
function restoreCountdownState() { 
    const saved = localStorage.getItem( COUNTDOWN_CACHE_KEY ); 
    if (!saved) { return false; } try { 
        const data = JSON.parse(saved); 
        // Cache hanya berlaku untuk hari yang sama 
        if ( data.date !== today_date ) { 
            clearCountdownState(); 
            return false; 
        } 
        // Jika fase sudah selesai 
        if ( data.endTime && Date.now() >= data.endTime ) { 
            clearCountdownState();
            return false; 
        } 
        countdownState = { mode: data.mode || "waiting", prayer: data.prayer || null, startTime: data.startTime || null, endTime: data.endTime || null, isJumat: data.isJumat === true }; 
        // tlog( "🔒 Countdown dipulihkan:", countdownState ); 
        return true; 
    } catch (error) { 
        console.warn( "Gagal restore countdown:", error ); 
        clearCountdownState(); 
        return false; 
    } 
} 
// ============================================================ 
// CLEAR CACHE 
// ============================================================ 
function clearCountdownState() { 
    localStorage.removeItem( COUNTDOWN_CACHE_KEY ); 
    countdownState = { mode: "waiting", prayer: null, startTime: null, endTime: null, isJumat: false }; 
} 
// ============================================================ 
// SET STATE 
// ============================================================ 
function setCountdownState( mode, prayer, startTime, endTime, isJumat = false ) { 
    countdownState = { mode: mode, prayer: prayer, startTime: startTime, endTime: endTime, isJumat: isJumat }; 
    saveCountdownState(); 
} 
// ============================================================ 
// FORMAT COUNTDOWN 
// ============================================================ 
function formatCountdown(diff) { 
    if (diff < 0) { 
        diff = 0; 
    } 
    const totalSeconds = Math.floor(diff / 1000); 
    const hours = Math.floor( totalSeconds / 3600 ); 
    const minutes = Math.floor( (totalSeconds % 3600) / 60 );
    const seconds = totalSeconds % 60; 

    return [ String(hours).padStart(2, "0"), String(minutes).padStart(2, "0"), String(seconds).padStart(2, "0") ].join(" : "); 
} 

// ============================================================
// UPDATE COUNTDOWN UTAMA
// ============================================================
function updateCountdown() {

    if (!jadwal || Object.keys(jadwal).length === 0) {
        return;
    }

    const now = new Date();
    const nowMs = now.getTime();

    const prayers = getPrayerTimes();

    if (!prayers.length) {
        return;
    }


    // ========================================================
    // 1. RESTORE / PROSES STATE AKTIF
    // ========================================================

    if (
        countdownState.endTime &&
        nowMs < countdownState.endTime
    ) {

        const diff =
            countdownState.endTime - nowMs;


        // ====================================================
        // AZAN
        // ====================================================

        if (countdownState.mode === "azan") {

            $("#statusSholat")
                .html("Adzan " + countdownState.prayer);

            $("#Nextprayer")
                .html(countdownState.prayer);

            $("#countdown").html(formatCountdown(diff)).show();

            return;
        }


        // ====================================================
        // IQOMAH
        // ====================================================

        if (countdownState.mode === "iqomah") {

            $("#statusSholat").html("Menuju Iqomah " +countdownState.prayer);

            $("#Nextprayer")
                .html(countdownState.prayer);

            $("#countdown")
                .html(formatCountdown(diff))
                .show();

            return;
        }


        // ====================================================
        // JAMAAH
        // ====================================================

        if (countdownState.mode === "jamaah") {

            $("#statusSholat").html("Sholat " +countdownState.prayer +" berjamaah");

            $("#Nextprayer")
                .html(countdownState.prayer);

            $("#countdown")
                .html(formatCountdown(diff))
                .show();

            return;
        }


        // ====================================================
        // JUMATAN
        // ====================================================

        if (countdownState.mode === "jumatan") {

            $("#statusSholat").html("Khutbah dan sholat Jum'at sedang berlangsung");

            $("#Nextprayer")
                .html("Sholat Jum'at");

            $("#countdown")
                .html(formatCountdown(diff))
                .show();

            $("#NextPrayerTime")
                .hide();

            return;
        }
    }


    // ========================================================
    // 2. STATE SEBELUMNYA SUDAH SELESAI
    // ========================================================

    if (
        countdownState.endTime &&
        nowMs >= countdownState.endTime
    ) {

        const mode =
            countdownState.mode;

        const prayerName =
            countdownState.prayer;


        // ====================================================
        // AZAN SELESAI → IQOMAH
        // ====================================================

        if (mode === "azan") {

            const prayer =
                prayers.find(
                    p => p.name === prayerName
                );

            if (prayer) {

                const menitIqomah =
                    jedaIqomah(
                        prayer.name
                    );

                const iqomahEnd =
                    prayer.time.getTime() +
                    menitIqomah * 60000;


                // Jika jeda iqomah 0
                // langsung menuju jamaah
                if (menitIqomah <= 0) {

                    const durasi =
                        durasiJamaah(
                            prayer.name
                        );

                    const jamaahEnd =
                        nowMs +
                        durasi * 60000;


                    setCountdownState(
                        "jamaah",
                        prayer.name,
                        nowMs,
                        jamaahEnd,
                        false
                    );

                    return;
                }


                setCountdownState(
                    "iqomah",
                    prayer.name,
                    prayer.time.getTime(),
                    iqomahEnd,
                    false
                );

                return;
            }
        }


        // ====================================================
        // IQOMAH SELESAI → JAMAAH
        // ====================================================

        if (mode === "iqomah") {

            const prayer =
                prayers.find(
                    p => p.name === prayerName
                );

            if (prayer) {

                // 🔊 Beep hanya sekali ketika Iqomah selesai 
                playEndIqomah();

                const durasi =
                    durasiJamaah(
                        prayer.name
                    );


                const jamaahEnd =
                    nowMs +
                    durasi * 60000;


                // Jika durasi jamaah 0
                // langsung selesai
                if (durasi <= 0) {

                    clearCountdownState();

                    return;
                }


                setCountdownState(
                    "jamaah",
                    prayer.name,
                    nowMs,
                    jamaahEnd,
                    false
                );

                return;
            }
        }


        // ====================================================
        // JAMAAH SELESAI
        // ====================================================

        if (mode === "jamaah") {

            clearCountdownState();

        }


        // ====================================================
        // JUMATAN SELESAI
        // ====================================================

        if (mode === "jumatan") {

            clearCountdownState();

        }
    }


    // ========================================================
    // 3. KHUSUS SHOLAT JUMAT
    // ========================================================

    if (now.getDay() === 5) {

        const zuhur =
            prayers.find(
                p => p.name === "Zuhur"
            );


        if (zuhur) {

            const mulaiKhutbah =
                zuhur.time.getTime() -
                KHUTBAH_MULAI_SEBELUM *
                60000;


            const selesaiJumat =
                mulaiKhutbah +
                KHUTBAH_TOTAL *
                60000;


            // ================================================
            // SEDANG KHUTBAH / SHOLAT JUMAT
            // ================================================

            if (
                nowMs >= mulaiKhutbah &&
                nowMs < selesaiJumat
            ) {

                // Hanya set jika state berubah
                if (
                    countdownState.mode !== "jumatan"
                ) {

                    setCountdownState(
                        "jumatan",
                        "Zuhur",
                        mulaiKhutbah,
                        selesaiJumat,
                        true
                    );
                }


                const diff =
                    selesaiJumat -
                    nowMs;


                $("#statusSholat").html("Khutbah dan sholat Jum'at sedang berlangsung");

                $("#Nextprayer")
                    .html("Sholat Jum'at");

                $("#countdown")
                    .html(formatCountdown(diff))
                    .show();

                $("#NextPrayerTime")
                    .hide();

                return;
            }
        }
    }


    // ========================================================
    // 4. CARI SHOLAT YANG SUDAH / SEDANG BERLANGSUNG
    // ========================================================

    const currentPrayer =
        getCurrentPrayerTime();


    if (currentPrayer) {

        const prayerTime =
            currentPrayer.time.getTime();


        // ====================================================
        // BATAS AKHIR ADZAN
        // ====================================================

        const azanEnd =
            prayerTime +
            AZAN_DURASI * 60000;


        // ====================================================
        // WAKTU ADZAN
        // ====================================================

        if (
            nowMs >= prayerTime &&
            nowMs < azanEnd
        ) {

            // Jika belum masuk state azan
            if (
                countdownState.mode !== "azan" ||
                countdownState.prayer !==
                currentPrayer.name
            ) {

                setCountdownState(
                    "azan",
                    currentPrayer.name,
                    prayerTime,
                    azanEnd,
                    false
                );
                // 🔊 Beep hanya sekali ketika Adzan dimulai 
                playStartAzan(); 
                return;
            }


            const diff = azanEnd - nowMs;


            $("#statusSholat").html("Adzan " +currentPrayer.name);

            $("#Nextprayer").html(currentPrayer.name);

            $("#NextPrayerTime").html(currentPrayer.time.toLocaleTimeString("id-ID",{hour: "2-digit",minute: "2-digit"}).replace(".", ":") +" WIB");

            $("#countdown").html(formatCountdown(diff)).show();
            $("#NextPrayerTime").show();

            

            return;
        }


        // ====================================================
        // SETELAH ADZAN → IQOMAH
        // ====================================================

        if (
            nowMs >= azanEnd &&
            countdownState.mode === "azan"
        ) {

            const menitIqomah =
                jedaIqomah(
                    currentPrayer.name
                );


            const iqomahEnd =
                prayerTime +
                menitIqomah *
                60000;


            // ================================================
            // Jika waktu iqomah sudah lewat
            // ================================================

            if (
                nowMs < iqomahEnd &&
                menitIqomah > 0
            ) {

                setCountdownState(
                    "iqomah",
                    currentPrayer.name,
                    prayerTime,
                    iqomahEnd,
                    false
                );

                return;
            }


            // ================================================
            // Jika iqomah 0 atau sudah lewat
            // langsung jamaah
            // ================================================

            const durasi =
                durasiJamaah(
                    currentPrayer.name
                );


            if (durasi > 0) {

                const jamaahEnd =
                    nowMs +
                    durasi * 60000;


                setCountdownState(
                    "jamaah",
                    currentPrayer.name,
                    nowMs,
                    jamaahEnd,
                    false
                );

                return;
            }


            clearCountdownState();

        }
    }


    // ========================================================
    // 5. MENUJU SHOLAT BERIKUTNYA
    // ========================================================

    const nextPrayer =
        getNextPrayerTime();


    if (nextPrayer) {

        const diff =
            nextPrayer.time.getTime() -
            nowMs;


        $("#statusSholat").html("Azan dalam waktu");

        $("#Nextprayer").html(nextPrayer.name);

        $("#NextPrayerTime")
            .html(
                nextPrayer.time
                    .toLocaleTimeString(
                        "id-ID",
                        {
                            hour: "2-digit",
                            minute: "2-digit"
                        }
                    )
                    .replace(".", ":") +
                " WIB"
            )
            .show();

        $("#countdown")
            .html(
                "- " +
                formatCountdown(diff)
            )
            .show();

        return;
    }


    // ========================================================
    // 6. SETELAH ISYA
    // ========================================================

    clearCountdownState();

    $("#Nextprayer")
        .html("-");

    $("#countdown")
        .html("00 : 00 : 00");

    $("#statusSholat").html("Waktu terbaik untuk ibadah sunnah<br>yang dikerjakan pada malam hari");
}
// ============================================================ 
// UPDATE SETIAP DETIK 
// ============================================================ 
setInterval( updateCountdown, 1000 ); 
// ============================================================ 
// SINKRONISASI JEDA 
// ============================================================ 
function syncJeda() { 
    fetch( "https://masarmuttaqi.github.io/masjid-info/src/json/jeda_iqomah.json" )
    .then( response => response.json() ) 
    .then( data => { 
        jeda = data; 
        // tlog( "✅ Data jeda diperbarui" ); 
        updateCountdown(); 
    })
    .catch( err => console.error(err) ); 
}
setInterval( syncJeda, 30000 ); 

// ============================================================ 
// INIT 
// ============================================================ 
window.addEventListener( 
    "load", 
    () => { 
    syncJeda(); 
    restoreCountdownState(); 
    updateCountdown(); 
    }
);





