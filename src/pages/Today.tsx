import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { boothApi } from '../api/booth.api'
import { usePolling } from '../hooks/usePolling'
import { FilmFrame } from '../components/FilmFrame'
import { FilmTray } from '../components/FilmTray'
import { BulbRow, ErrorScreen, ErrorText, GhostButton, LoadingScreen, PrimaryButton, SecondaryButton, TabBar } from '../components/ui'
import type { TodayRollState } from '../types/domain'
import type { ValidLook, ValidPaper, ValidStickerSet } from '../constants/theme'

const formatRollDate = (iso: string): string => {
  const d = new Date(`${iso}T00:00:00`)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())} · ${pad(d.getMonth() + 1)} · ${String(d.getFullYear()).slice(2)}`
}

function Today() {
  const navigate = useNavigate()
  const { token, user } = useSessionStore()
  const [state, setState] = useState<TodayRollState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [togetherBusy, setTogetherBusy] = useState(false)
  const [togetherMessage, setTogetherMessage] = useState<string | null>(null)
  const previousInviteRef = useRef<TodayRollState['together_invite']>(null)

  const load = useCallback(async () => {
    if (!token) return
    try {
      const result = await boothApi.today(token)
      setState(result)
      setError(null)
    } catch {
      setError('Could not load today\'s roll.')
    }
  }, [token])

  useEffect(() => {
    if (!user?.couple_id) navigate('/pair', { replace: true })
  }, [user, navigate])

  // Poll faster while a together-invite is in flight -- both partners are
  // physically together for this, so a slow 8s poll would feel broken.
  usePolling(load, state?.together_invite ? 2000 : 8000, !!token && !!user?.couple_id)

  const invite = state?.together_invite ?? null
  const sentByMe = invite ? invite.invited_by_user_id === user?.id : false

  // The invite just disappeared without ever being accepted -- it was
  // declined or timed out. Only the sender needs telling; the recipient
  // simply sees the prompt vanish.
  useEffect(() => {
    const prev = previousInviteRef.current
    if (prev && !invite && prev.invited_by_user_id === user?.id && prev.status === 'pending') {
      setTogetherMessage("Your partner didn't accept in time -- shoot solo instead.")
    }
    previousInviteRef.current = invite
  }, [invite, user?.id])

  // Once the partner accepts, the sender's device jumps straight into the
  // camera -- the invite already named which slot and that it's their turn.
  useEffect(() => {
    if (invite && sentByMe && invite.status === 'accepted') {
      navigate(`/capture?slot=${invite.slot_index}&together=1`)
    }
  }, [invite, sentByMe, navigate])

  const goCta = () => {
    if (!state) return
    // A slot with a closed window and no photo is missed, not blocking --
    // skip past it to whichever later slot is still actually shootable.
    const nothingLeftToShoot = state.exposures.every((e) => e.has_my_photo || e.is_missed)
    if (nothingLeftToShoot) return navigate('/strip')
    if (!state.first_shot_user_id) return navigate('/pick')
    const nextSlot = state.exposures.find((e) => !e.has_my_photo && !e.is_missed)?.slot_index ?? 0
    navigate(`/capture?slot=${nextSlot}`)
  }

  const sendTogetherInvite = async () => {
    if (!token || !state) return
    const nextUnshot = state.exposures.find((e) => !e.has_my_photo && !e.is_missed)
    if (!nextUnshot) return
    setTogetherBusy(true)
    setTogetherMessage(null)
    try {
      await boothApi.sendTogetherInvite(token, nextUnshot.slot_index)
      await load()
    } catch (err) {
      setTogetherMessage(err instanceof Error ? err.message : 'Could not send the invite. Try again.')
    } finally {
      setTogetherBusy(false)
    }
  }

  const cancelTogetherInvite = async () => {
    if (!token) return
    setTogetherBusy(true)
    try {
      await boothApi.cancelTogetherInvite(token)
      await load()
    } finally {
      setTogetherBusy(false)
    }
  }

  const respondTogetherInvite = async (accept: boolean) => {
    if (!token) return
    setTogetherBusy(true)
    try {
      await boothApi.respondTogetherInvite(token, accept)
      await load()
    } finally {
      setTogetherBusy(false)
    }
  }

  if (error) return <ErrorScreen message={error} onRetry={load} />
  if (!state) return <LoadingScreen label="Getting today's roll…" />

  const exposuresLeft = state.exposures.filter((e) => !e.has_my_photo && !e.is_missed).length
  // Seat A is always on the left, seat B always on the right -- fixed
  // regardless of who's currently logged in, so the strip looks the same
  // physical object to both partners rather than rearranging per viewer.
  const mineOnLeft = user?.seat === 'A'
  const myName = user?.display_name ?? 'You'
  const partnerName = state.partner_info?.display_name ?? '…'
  const leftName = mineOnLeft ? myName : partnerName
  const rightName = mineOnLeft ? partnerName : myName

  const nextUnshot = state.exposures.find((e) => !e.has_my_photo && !e.is_missed)
  const canOfferTogether = Boolean(nextUnshot?.can_shoot_together) && !invite
  const inviteSlotLabel = invite ? state.exposures.find((e) => e.slot_index === invite.slot_index)?.label ?? 'exposure' : ''
  const isIncomingPending = Boolean(invite && !sentByMe && invite.status === 'pending')
  const isIncomingAccepted = Boolean(invite && !sentByMe && invite.status === 'accepted')
  const isSentPending = Boolean(invite && sentByMe && invite.status === 'pending')

  return (
    <div style={{ minHeight: '100svh', background: 'linear-gradient(180deg,#26120F,#1A0D0B)', paddingBottom: 108, boxSizing: 'border-box' }}>
      <div
        style={{
          padding: '52px 20px 18px',
          background: 'linear-gradient(180deg,#6B1D24,#4A151B)',
          borderBottom: '2px solid #C08A2E',
          color: '#F0E3C8',
          fontFamily: 'Archivo, system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ font: "700 9.5px/1 Archivo", letterSpacing: '.24em', textTransform: 'uppercase', color: '#E8B65A' }}>
              Roll no. {state.roll_number}
            </div>
            <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 29, lineHeight: 1.08, marginTop: 8 }}>
              {exposuresLeft === 0 ? 'All exposures printed' : `${exposuresLeft} exposure${exposuresLeft === 1 ? '' : 's'} left today`}
            </div>
          </div>
          <div style={{ textAlign: 'right', flex: 'none' }}>
            <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 34, lineHeight: 1, color: '#E8B65A' }}>
              {state.streak_days}
            </div>
            <div style={{ font: "600 8.5px Archivo", letterSpacing: '.18em', textTransform: 'uppercase', opacity: 0.6, marginTop: 3 }}>
              day streak
            </div>
          </div>
        </div>
        <BulbRow />
      </div>

      <div style={{ padding: '22px 20px 0' }}>
        <FilmTray
          paper={state.paper as ValidPaper}
          footerLeft={`${leftName} & ${rightName}`}
          footerRight={formatRollDate(state.roll_date)}
        >
          {state.exposures.map((exp, i) => (
            <FilmFrame
              key={exp.slot_index}
              label={exp.label}
              window={exp.window}
              myPhotoUrl={exp.my_photo_url}
              partnerPhotoUrl={exp.partner_photo_url}
              hasMyPhoto={exp.has_my_photo}
              hasPartnerPhoto={exp.has_partner_photo}
              mineOnLeft={mineOnLeft}
              isLive={exp.is_live}
              isMissed={exp.is_missed}
              look={state.look as ValidLook}
              paper={state.paper as ValidPaper}
              stickerSet={state.sticker_set as ValidStickerSet}
              stickerIndex={i}
              onClick={() => {
                const nothingLeftToShoot = state.exposures.every((e) => e.has_my_photo || e.is_missed)
                if (exp.has_my_photo && nothingLeftToShoot) navigate('/strip')
              }}
            />
          ))}
        </FilmTray>
      </div>

      {state.partner_info && (
        <div
          style={{
            margin: '20px 20px 0',
            borderTop: '1px solid rgba(240,227,200,.12)',
            paddingTop: 14,
            fontSize: 12.5,
            lineHeight: 1.45,
            color: 'rgba(240,227,200,.55)',
            fontFamily: 'Archivo, system-ui, sans-serif',
          }}
        >
          {state.partner_info.display_name} is{' '}
          <strong style={{ color: '#E8B65A', fontWeight: 600 }}>
            {Math.abs(state.partner_info.timezone_offset_hours)} hours {state.partner_info.timezone_offset_hours >= 0 ? 'ahead' : 'behind'}
          </strong>
          .
        </div>
      )}

      <div style={{ padding: '24px 20px 0' }}>
        <button
          onClick={goCta}
          style={{
            width: '100%',
            background: 'linear-gradient(180deg,#E8B65A,#A9741F)',
            color: '#2A1512',
            border: 0,
            borderRadius: 4,
            padding: 16,
            font: "700 12px Archivo",
            letterSpacing: '.2em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,.5), 0 8px 24px rgba(232,182,90,.25)',
          }}
        >
          {state.cta_label}
        </button>
        <div style={{ textAlign: 'center', fontSize: 11.5, color: 'rgba(240,227,200,.45)', marginTop: 9 }}>{state.cta_hint}</div>

        {canOfferTogether && (
          <SecondaryButton onClick={sendTogetherInvite} disabled={togetherBusy} style={{ marginTop: 12 }}>
            {togetherBusy ? 'Sending…' : `Shoot ${nextUnshot!.label.toLowerCase()} together instead`}
          </SecondaryButton>
        )}
        {togetherMessage && <div style={{ textAlign: 'center', marginTop: 8 }}><ErrorText>{togetherMessage}</ErrorText></div>}

        <div style={{ textAlign: 'center' }}>
          <GhostButton onClick={() => navigate('/pick')} style={{ marginTop: 2 }}>
            Change look
          </GhostButton>
        </div>
      </div>

      <TabBar active="today" onNavigate={(tab) => navigate(tab === 'today' ? '/today' : `/${tab}`)} />

      {(isSentPending || isIncomingPending || isIncomingAccepted) && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(10,5,4,.75)',
            display: 'grid',
            placeItems: 'center',
            padding: 28,
            zIndex: 50,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 320,
              background: '#2A1512',
              border: '1px solid rgba(232,182,90,.4)',
              borderRadius: 6,
              padding: '26px 22px',
              textAlign: 'center',
              color: '#F0E3C8',
              fontFamily: 'Archivo, system-ui, sans-serif',
              boxShadow: '0 24px 60px -16px rgba(0,0,0,.8)',
            }}
          >
            <div style={{ font: "700 9.5px Archivo", letterSpacing: '.22em', textTransform: 'uppercase', color: '#E8B65A' }}>
              Shoot together
            </div>

            {isIncomingPending && (
              <>
                <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 20, lineHeight: 1.3, marginTop: 10 }}>
                  {partnerName} wants to take the {inviteSlotLabel.toLowerCase()} exposure together
                </div>
                <div style={{ fontSize: 12.5, color: 'rgba(240,227,200,.6)', marginTop: 8 }}>
                  One shared photo fills both your seats -- no need to shoot separately.
                </div>
                <div style={{ display: 'flex', gap: 9, marginTop: 20 }}>
                  <SecondaryButton onClick={() => respondTogetherInvite(false)} disabled={togetherBusy} style={{ flex: 1 }}>
                    Not now
                  </SecondaryButton>
                  <PrimaryButton onClick={() => respondTogetherInvite(true)} disabled={togetherBusy} style={{ flex: 1 }}>
                    Accept
                  </PrimaryButton>
                </div>
              </>
            )}

            {isIncomingAccepted && (
              <>
                <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 20, marginTop: 10 }}>
                  Say cheese!
                </div>
                <div style={{ fontSize: 12.5, color: 'rgba(240,227,200,.6)', marginTop: 8, animation: 'waitPulse 2.4s ease-in-out infinite' }}>
                  Waiting for {partnerName} to snap the {inviteSlotLabel.toLowerCase()} exposure on their camera…
                </div>
              </>
            )}

            {isSentPending && (
              <>
                <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 20, marginTop: 10 }}>
                  Waiting for {partnerName} to accept…
                </div>
                <div style={{ fontSize: 12.5, color: 'rgba(240,227,200,.6)', marginTop: 8 }}>
                  Keep this open -- you'll jump straight to the camera once they say yes.
                </div>
                <SecondaryButton onClick={cancelTogetherInvite} disabled={togetherBusy} style={{ marginTop: 20 }}>
                  Cancel
                </SecondaryButton>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default Today
