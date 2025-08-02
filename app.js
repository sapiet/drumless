const { useState, useEffect } = React;

const url = "https://docs.google.com/spreadsheets/d/1AGIxKf9R7VEVGQmJLc7UEi2mt_yt7pVtpqyDR3DfuQ0/export?format=csv&gid=0"

const fetchCsv = async (url) => {
    const res = await fetch(url)
    const text = await res.text()

    const [headersLine, ...rows] = text.trim().split('\n')
    const headers = headersLine.split(',')

    return rows.map(row => {
        const values = row.split(',')
        const object = Object.fromEntries(headers.map((h, i) => [h, values[i]]))
        const data = {
            id: object.Number,
            bpm: object.bpm,
            band: object['Band / Artist'],
            name: object.Song,
            url: object['Video Link'],
        }
        return data
    }).filter(d => d.url);
}

const normalizeText = (text) => {
  return text
    .normalize("NFD")              // Sépare les lettres et les accents
    .replace(/[\u0300-\u036f]/g, '') // Supprime les accents
    .toLowerCase();               // Passe en minuscules
}

const filterSongsByQuery = (songs, query) => {
    const normQuery = normalizeText(query)

    return songs.filter(song =>
        normalizeText(song.name).includes(normQuery) ||
        normalizeText(song.band).includes(normQuery)
    )
}

const extractId = (url) => {
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/)
    const videoId = match ? match[1] : null

    return videoId
}

var player;

function play(id) {
    if (player) {
        player.loadVideoById(id);
        return;
    }

    player = new YT.Player('video', {
        videoId: id,
        events: {
            'onStateChange': event => {}
        },
        playerVars: {
            autoplay: 1,
            origin: window.location.origin
        }
    });
}

const App = () => {
    const [query, setQuery] = useState('')
    const [songs, setSongs] = useState([])
    const [results, setResults] = useState([])
    const [selectedSong, setSelectedSong] = useState()
    const [isSearching, setIsSearching] = useState(true)
    const [isLoading, setIsLoading] = useState(true)
    const [isLoaderVisible, setIsLoaderVisible] = useState(true)

    useEffect(() => {
        if (!isLoading) {
            // Donne le temps à la transition d'opacité de se faire (0.5s ici)
            setTimeout(() => {
                setIsLoaderVisible(false)
            }, 500)
        }
    }, [isLoading])

    useEffect(() => {
        loadData()
    }, [])

    useEffect(() => {
        setResults(query ? filterSongsByQuery(songs, query) : [])
        setIsSearching(query.length > 0)
    }, [query])

    const loadData = async () => {
        const data = await fetchCsv(url)
        setSongs(data)
        setIsLoading(false)
    }

    const onSelectedSong = (song) => {
        setIsSearching(false)
        setSelectedSong(song)
        play(extractId(song.url))
    }

    return (
        <div className="flex flex-col h-full">
            {isLoaderVisible && (
                <div
                    className={`fixed inset-0 z-50 flex justify-center items-center transition-opacity duration-500 bg-white ${
                        isLoading ? 'opacity-100' : 'opacity-0'
                    }`}
                >
                    <div className="flex gap-4 items-center">
                        <img src="logo.jpg" alt="DrumLess" />

                        <div className="font-primary text-5xl">
                            DrumLess
                        </div>
                    </div>
                </div>
            )}

            <div className="p-2 flex justify-center bg-slate-50">
                <div className="relative">
                    <img
                        src="logo.jpg"
                        alt="DrumLess"
                        className="absolute top-[6px] left-[6px] w-[30px] h-[30px]"
                    />

                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        className="border py-2 pr-4 pl-12 font-2xl w-[400px] max-w-full rounded-sm"
                        placeholder="Search a song ..."
                        autoFocus
                        onFocus={() => setIsSearching(true)}
                    />
                </div>
            </div>

            <div
                className={`mt-2 mx-2 ${isSearching === false && selectedSong ? "" : "hidden"}`}
            >
                <div
                    className="relative w-full overflow-hidden"
                    style={{
                        paddingTop: "56.25%"
                    }}
                >
                    <div
                        id="video"
                        className="rounded-sm"
                    ></div>
                </div>
            </div>

            {isSearching === true && <div className="mt-2 flex flex-wrap">
                {results.map((song) => (
                    <div
                        key={song.id}
                        className="w-full md:w-1/4"
                        onClick={() => onSelectedSong(song)}
                    >
                        <div className="m-2 p-2 border rounded-sm hover:shadow-sm cursor-pointer flex">
                            <img
                                src={`https://i.ytimg.com/vi/${extractId(song.url)}/hqdefault.jpg`}
                                alt={song.name}
                                className="w-1/3 rounded-sm"
                            />

                            <div
                                className="w-3/4 p-4 flex flex-col justify-center"
                            >
                                <div className="font-semibold">
                                    {song.band}
                                </div>

                                <div>
                                    {song.name}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>}

            <footer className="mt-auto">
                <div className="mt-2 px-4 py-4 flex justify-between bg-slate-50">
                    <a
                        href="https://www.youtube.com/@DrumLess"
                        target="_blank"
                        className="font-primary underline"
                    >
                        DrumLess
                    </a>

                    <div>
                        Contact:
                        {' '}
                        <a
                            href="mailto:xavier.quievre@gmail.com"
                            className="underline"
                            >
                            xavier.quievre@gmail.com
                        </a>
                    </div>
                </div>
            </footer>
        </div>
    )
}

const root = ReactDOM.createRoot(document.getElementById('app'))
root.render(<App />)
